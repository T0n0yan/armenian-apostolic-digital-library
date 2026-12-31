// Եկեղեցին Mac-ից կայք և հակառակը՝ մեկ ֆայլով։
import { pack, unpack, type Item } from "./pack";
import { server } from "./server";
import type { Project, Scan, Space } from "./types";

export async function toFile({ id, name, parts, scans }: Project): Promise<Blob> {
  const paths = new Set([...parts.map((part) => part.image), scans.out?.file, scans.in?.file].filter((path) => path !== undefined));
  const files = await Promise.all([...paths].map(async (path): Promise<Item> => {
    const answer = await fetch(server.file(id, path)).catch(() => null);
    if (!answer?.ok) throw new Error("Նկարներից կամ սկաններից մեկը չբերվեց։ Փորձիր նորից։");
    return { path, blob: await answer.blob() };
  }));
  return pack({ name, parts, scans, files });
}

/** Ամեն ինչ դնում է նոր եկեղեցու մեջ. եթե կիսատ մնաց, կիսատը հանվում է։ */
export async function fromFile(file: Blob, onPart: (part: number) => void): Promise<Project> {
  const { name, parts, scans, files } = await unpack(file), made = await server.create(name, []);
  try {
    const names = new Map<string, string>(), all = files.reduce((sum, { blob }) => sum + blob.size, 0) || 1;
    let before = 0;
    for (const { path, blob } of files) {
      const space = (["out", "in"] as Space[]).find((key) => scans[key]?.file === path);
      const { file: fresh } = space ? await server.putScan(made.id, space, blob, (part) => onPart((before + part * blob.size) / all)) : await server.image(made.id, new File([blob], path.split("/").pop()!, { type: blob.type }));
      names.set(path, fresh);
      before += blob.size;
      onPart(before / all);
    }
    const moved = (scan?: Scan) => (scan ? { ...scan, file: names.get(scan.file)! } : undefined);
    await server.save({ ...made, name, parts: parts.map((part) => (part.image ? { ...part, image: names.get(part.image) } : part)), scans: { out: moved(scans.out), in: moved(scans.in) } });
    return await server.open(made.id);
  } catch (error) { await server.remove(made.id).catch(() => undefined); throw error; }
}

/** Միայն սկանը՝ արդեն բաց եկեղեցու համար։ */
export async function scanFrom(file: Blob, id: string, space: Space, onPart: (part: number) => void): Promise<Scan> {
  const { scans, files } = await unpack(file), scan = scans[space], item = files.find(({ path }) => path === scan?.file);
  if (!scan || !item) throw new Error(`Այս ֆայլում ${space === "out" ? "դրսի" : "ներսի"} սկան չկա`);
  return { ...scan, file: (await server.putScan(id, space, item.blob, onPart)).file };
}

// Ինչ է անում այս ֆայլը. պահում և բացում է .church ֆայլը. կանչում են home.tsx-ը, save.tsx-ը և scan-site.tsx-ը։
