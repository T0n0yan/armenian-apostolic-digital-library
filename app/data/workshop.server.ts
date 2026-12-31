// Արհեստանոցի եկեղեցիների պահոցը կայքում. նկարագրությունը՝ D1-ում, ֆայլերը՝ R2-ի գաղտնի թղթապանակում։
import type { Project } from "../workshop/types";

export class Refuse extends Error { constructor(readonly status: number, text: string) { super(text); } }
export const TRASH_DAYS = 30;
/** D1-ի մեկ տողը մինչև 2 ՄԲ է. մի քիչ տեղ ենք թողնում։ */
const MAX_DATA = 1_500_000;
/** Workers-ը ընդունում է մինչև 100 ՄԲ։ */
const MAX_FILE = 95_000_000;
const FILE = /^(?:images|scan|export)\/[a-z0-9-]{1,60}\.(glb|webp|jpg|png)$/u;
const TYPES: Record<string, string> = { glb: "model/gltf-binary", webp: "image/webp", jpg: "image/jpeg", png: "image/png" };
const PICTURES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };
const missing = () => new Refuse(404, "Այդպիսի եկեղեցի չկա");
type Row = { id: string; folder: string; name: string; rev: number; data_json: string };
export type Store = { db: D1Database; files: R2Bucket };

function clean(input: unknown) {
  const { name, parts, scans } = (input && typeof input === "object" ? input : {}) as Partial<Project>;
  const list = Array.isArray(parts) ? parts.slice(0, 3000) : [];
  const json = JSON.stringify({ parts: list, scans: scans && typeof scans === "object" ? scans : {} });
  if (new TextEncoder().encode(json).length > MAX_DATA) throw new Refuse(413, "Եկեղեցին շատ մեծ է պահելու համար");
  return { name: String(name || "Նոր եկեղեցի").slice(0, 80), count: list.length, json };
}

async function row({ db }: Store, id: string) {
  const found = await db.prepare("SELECT id, folder, name, rev, data_json FROM workshop_churches WHERE id = ? AND deleted_at IS NULL").bind(id).first<Row>();
  if (!found) throw missing();
  return found;
}

export async function open(store: Store, id: string): Promise<Project> {
  const { name, rev, data_json } = await row(store, id);
  return { id, rev, name, ...(JSON.parse(data_json) as Pick<Project, "parts" | "scans">) };
}

export async function revision({ db }: Store, id: string) {
  const found = await db.prepare("SELECT rev FROM workshop_churches WHERE id = ? AND deleted_at IS NULL").bind(id).first<{ rev: number }>();
  if (!found) throw missing();
  return found;
}

export async function create(store: Store, input: unknown) {
  const { name, count, json } = clean(input), id = crypto.randomUUID().replaceAll("-", "").slice(0, 16);
  // Պահոցի հանրային հասցեն (media.apostolic.am) ֆայլը կտար միայն ճիշտ հասցեն իմացողին. այն գուշակել հնարավոր չէ
  const folder = crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
  await store.db.prepare("INSERT INTO workshop_churches (id, folder, name, parts_count, data_json, changed_at) VALUES (?, ?, ?, ?, ?, ?)").bind(id, folder, name, count, json, Date.now()).run();
  return open(store, id);
}

/** Պահել. եթե ուրիշ սարքից արդեն նորն է պահված, հինը վրան չի գրվում։ */
export async function save(store: Store, id: string, input: unknown) {
  const { name, count, json } = clean(input), rev = Number((input as Partial<Project> | null)?.rev);
  const done = await store.db.prepare("UPDATE workshop_churches SET name = ?, parts_count = ?, data_json = ?, changed_at = ?, rev = rev + 1 WHERE id = ? AND rev = ? AND deleted_at IS NULL RETURNING rev")
    .bind(name, count, json, Date.now(), id, Number.isInteger(rev) ? rev : 0).first<{ rev: number }>();
  if (done) return done;
  await revision(store, id);
  throw new Refuse(409, "Ուրիշ սարքից փոխվել է");
}

export async function list({ db }: Store, deleted = false) {
  const { results } = await db.prepare(`SELECT id, name, changed_at, parts_count, has_cover FROM workshop_churches WHERE deleted_at IS ${deleted ? "NOT NULL" : "NULL"} ORDER BY changed_at DESC LIMIT 500`)
    .all<{ id: string; name: string; changed_at: number; parts_count: number; has_cover: number }>();
  return results.map((item) => ({ id: item.id, name: item.name, changed: item.changed_at, parts: item.parts_count, cover: item.has_cover === 1 }));
}

export async function setDeleted({ db }: Store, id: string, deleted: boolean) {
  const { meta } = await db.prepare(`UPDATE workshop_churches SET deleted_at = ? WHERE id = ? AND deleted_at IS ${deleted ? "NULL" : "NOT NULL"}`).bind(deleted ? Date.now() : null, id).run();
  if (!meta.changes) throw missing();
}

// ---------- ֆայլեր ----------
const at = (folder: string, path: string) => `workshop/${folder}/${path}`;

async function put({ files }: Store, folder: string, path: string, request: Request) {
  const size = Number(request.headers.get("content-length"));
  if (!request.body || !Number.isFinite(size) || size <= 0) throw new Refuse(400, "Ֆայլը դատարկ է");
  if (size > MAX_FILE) throw new Refuse(413, "Ֆայլը շատ մեծ է (առավելագույնը 95 ՄԲ)։ Սկանը հավաքիր «Սովորական» որակով։");
  await files.put(at(folder, path), request.body, { httpMetadata: { contentType: TYPES[path.split(".").pop()!], cacheControl: "private, no-store" } });
  return { file: path, size };
}

export async function putImage(store: Store, id: string, request: Request) {
  const { folder } = await row(store, id), end = PICTURES[(request.headers.get("content-type") ?? "").split(";")[0].trim()];
  if (!end) throw new Refuse(400, "Նկարը չբացվեց");
  return put(store, folder, `images/${stamp()}.${end}`, request);
}

export async function putCover(store: Store, id: string, request: Request) {
  const { folder } = await row(store, id);
  await put(store, folder, "cover.jpg", request);
  await store.db.prepare("UPDATE workshop_churches SET has_cover = 1 WHERE id = ?").bind(id).run();
}

export const putModel = async (store: Store, id: string, space: string, request: Request) => put(store, (await row(store, id)).folder, `export/${space}.glb`, request);

/** Նոր սկանը դնում է նախորդի կողքին, որ «Հետ»-ն աշխատի. ավելի հները ջնջվում են։ */
export async function putScan(store: Store, id: string, space: string, request: Request) {
  const { folder, data_json } = await row(store, id), now = (JSON.parse(data_json) as Pick<Project, "scans">).scans[space as "out" | "in"]?.file;
  const made = await put(store, folder, `scan/${space}-${stamp()}.glb`, request);
  const { objects } = await store.files.list({ prefix: at(folder, `scan/${space}-`) });
  const old = objects.map(({ key }) => key).filter((key) => key !== at(folder, made.file) && (!now || key !== at(folder, now)));
  if (old.length) await store.files.delete(old);
  return made;
}
const stamp = () => `${Date.now().toString(36)}${crypto.randomUUID().slice(0, 6)}`;

export async function readFile(store: Store, id: string, path: string) {
  if (path !== "cover.jpg" && !FILE.test(path)) throw new Refuse(404, "Ֆայլը չկա");
  const found = await store.files.get(at((await row(store, id)).folder, path));
  if (!found) throw new Refuse(404, "Ֆայլը չկա");
  // Նկարի և սկանի անունը չի կրկնվում, ուստի դիտարկիչը կարող է պահել. մոդելն ու շապիկը նույն անունով փոխվում են
  const keep = /^(?:images|scan)\//u.test(path);
  return new Response(found.body, { headers: { "content-type": TYPES[path.split(".").pop()!], "content-length": String(found.size), "cache-control": keep ? "private, max-age=86400" : "private, no-cache" } });
}

/** Գիշերը՝ 30 օրից վաղ ջնջված եկեղեցիները և իրենց ֆայլերը։ */
export async function removeOldChurches(store: Store) {
  const { results } = await store.db.prepare("SELECT id, folder FROM workshop_churches WHERE deleted_at < ? LIMIT 20").bind(Date.now() - TRASH_DAYS * 86_400_000).all<{ id: string; folder: string }>();
  for (const { id, folder } of results) {
    if (!/^[0-9a-f]{64}$/u.test(folder)) continue; // դատարկ անունը կջնջեր բոլորինը
    for (let more = true; more;) {
      const { objects, truncated } = await store.files.list({ prefix: at(folder, "") });
      if (objects.length) await store.files.delete(objects.map(({ key }) => key));
      more = truncated;
    }
    await store.db.prepare("DELETE FROM workshop_churches WHERE id = ?").bind(id).run();
  }
}

// Ինչ է անում այս ֆայլը. պահում և տալիս է արհեստանոցի եկեղեցիները. կանչում են admin-workshop-api.ts-ը և workers/app.ts-ը (գիշերային մաքրում)։
