// Եկեղեցին մեկ ֆայլով (.church)՝ սկզբում նկարագրությունը, հետո նկարներն ու սկանները՝ իրար հետևից։
import type { Part, Project, Space } from "./types";

export type Item = { path: string; blob: Blob };
export type Pack = Pick<Project, "name" | "parts" | "scans"> & { files: Item[] };
const MARK = "HYCHURCH", MAX_HEAD = 4_000_000;
const wrong = () => new Error("Սա արհեստանոցի ֆայլ չէ կամ վնասված է");

export function pack({ name, parts, scans, files }: Pack): Blob {
  const head = new TextEncoder().encode(JSON.stringify({ name, parts, scans, files: files.map(({ path, blob }) => ({ path, size: blob.size, type: blob.type })) }));
  const start = new Uint8Array(12);
  start.set(new TextEncoder().encode(MARK));
  new DataView(start.buffer).setUint32(8, head.length, true);
  return new Blob([start, head, ...files.map(({ blob }) => blob)]);
}

const triple = (value: unknown) => Array.isArray(value) && value.length === 3 && value.every((one) => Number.isFinite(one));
const good = (part: Part | null) => Boolean(part && typeof part.id === "string" && typeof part.type === "string" && (part.space === "out" || part.space === "in") && Number.isFinite(part.rot) && triple(part.at) && triple(part.size));

export async function unpack(file: Blob): Promise<Pack> {
  const start = await file.slice(0, 12).arrayBuffer();
  if (start.byteLength < 12 || new TextDecoder().decode(start.slice(0, 8)) !== MARK) throw wrong();
  const size = new DataView(start).getUint32(8, true);
  if (size > MAX_HEAD) throw wrong();
  let head: Project & { files: { path: string; size: number; type: string }[] };
  try { head = JSON.parse(await file.slice(12, 12 + size).text()); } catch { throw wrong(); }
  if (!Array.isArray(head?.parts) || !head.parts.every(good) || !Array.isArray(head.files)) throw wrong();
  let from = 12 + size;
  const files = head.files.map(({ path, size: length, type }) => { const blob = file.slice(from, from + length, type); from += length; if (blob.size !== length) throw wrong(); return { path: String(path), blob }; });
  const scans = Object.fromEntries((["out", "in"] as Space[]).flatMap((space) => { const scan = head.scans?.[space]; return scan && files.some(({ path }) => path === scan.file) ? [[space, scan]] : []; }));
  return { name: String(head.name || "Նոր եկեղեցի"), parts: head.parts, scans, files };
}

// Ինչ է անում այս ֆայլը. կազմում և կարդում է .church ֆայլը. կանչում է transfer.ts-ը։
