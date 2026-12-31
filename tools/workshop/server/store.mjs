// Եկեղեցիների պահոցը՝ ամեն եկեղեցի մեկ թղթապանակ է (project.json, media/, images/, scan/, export/)։
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { basename, extname, join, resolve, sep } from "node:path";
import { CHURCHES, TRASH } from "./paths.mjs";

const ID = /^[a-z0-9]{8,20}$/u;
export const SPACES = ["out", "in"];
const VIDEO = new Set([".mov", ".mp4", ".m4v", ".avi", ".mkv", ".webm"]);
const PHOTO = new Set([".jpg", ".jpeg", ".png", ".heic", ".heif", ".tif", ".tiff", ".webp"]);
export const kindOf = (name) => { const end = extname(name).toLowerCase(); return VIDEO.has(end) ? "video" : PHOTO.has(end) ? "photo" : null; };
export class Refuse extends Error { constructor(status, text) { super(text); this.status = status; } }

export function folder(id) {
  if (!ID.test(id)) throw new Refuse(404, "Այդպիսի եկեղեցի չկա");
  return join(CHURCHES, id);
}

/** Ֆայլը եկեղեցու թղթապանակի ներսում. դուրս գալու փորձը («../») մերժվում է։ */
export function inside(id, ...parts) {
  const root = folder(id), full = resolve(root, ...parts);
  if (!full.startsWith(root + sep)) throw new Refuse(400, "Սխալ հասցե");
  return full;
}

export async function read(id) {
  const file = join(folder(id), "project.json");
  if (!existsSync(file)) throw new Refuse(404, "Այդպիսի եկեղեցի չկա");
  return JSON.parse(await readFile(file, "utf8"));
}

/** Նախ ժամանակավոր ֆայլ, հետո անվանափոխում, որ լույսն անջատվելիս կիսատ չմնա։ */
async function write(id, project) {
  const file = join(folder(id), "project.json"), temp = `${file}.${randomBytes(4).toString("hex")}`;
  await writeFile(temp, JSON.stringify(project));
  await rename(temp, file);
  return project;
}

export async function create(input) {
  const id = randomBytes(6).toString("hex");
  await mkdir(folder(id), { recursive: true });
  return write(id, { ...clean(input), id, rev: 1, changed: Date.now() });
}

const clean = (input) => ({ name: String(input?.name || "Նոր եկեղեցի").slice(0, 80), parts: Array.isArray(input?.parts) ? input.parts.slice(0, 3000) : [], scans: input?.scans && typeof input.scans === "object" ? input.scans : {} });

/** Պահել. եթե ուրիշ սարքից արդեն նորն է պահված, հինը վրան չի գրվում։ */
const queue = new Map();
export function save(id, input) {
  const next = (queue.get(id) ?? Promise.resolve()).catch(() => undefined).then(async () => {
    const old = await read(id);
    if (input.rev !== old.rev) throw new Refuse(409, "Ուրիշ սարքից փոխվել է");
    return write(id, { ...old, ...clean(input), rev: old.rev + 1, changed: Date.now() });
  });
  queue.set(id, next);
  return next;
}

export async function list() {
  await mkdir(CHURCHES, { recursive: true });
  const all = await Promise.all((await readdir(CHURCHES)).filter((id) => ID.test(id)).map(async (id) => {
    try {
      const { name, changed, parts } = await read(id);
      return { id, name, changed, parts: parts.length, cover: existsSync(inside(id, "cover.jpg")) };
    } catch { return null; }
  }));
  return all.filter(Boolean).sort((a, b) => b.changed - a.changed);
}

async function toTrash(from, name) {
  await mkdir(TRASH, { recursive: true });
  await rename(from, join(TRASH, `${Date.now()}-${name}`));
}
/** Ջնջելը տեղափոխում է «Ջնջվածներ» թղթապանակ, իսկապես չի ջնջում։ */
export const remove = async (id) => { await read(id); await toTrash(folder(id), id); };

export async function media(id) {
  const all = await Promise.all(SPACES.map(async (space) => {
    const dir = inside(id, "media", space);
    if (!existsSync(dir)) return [];
    return Promise.all((await readdir(dir)).filter(kindOf).map(async (name) => ({ space, name, kind: kindOf(name), size: (await stat(join(dir, name))).size })));
  }));
  return all.flat();
}

/** Ազատ անուն նոր ֆայլի համար (նույն անունով երկրորդը՝ «-2»)։ */
export async function freeName(dir, raw) {
  const safe = basename(String(raw)).replace(/[^\p{L}\p{N}._ -]/gu, "_").replace(/^\.+/u, "") || "file";
  await mkdir(dir, { recursive: true });
  const end = extname(safe), stem = safe.slice(0, safe.length - end.length).slice(0, 80);
  let name = stem + end;
  for (let k = 2; existsSync(join(dir, name)); k++) name = `${stem}-${k}${end}`;
  return name;
}
export const removeMedia = (id, space, name) => toTrash(inside(id, "media", space, basename(name)), basename(name));

// Ինչ է անում այս ֆայլը. կարդում, պահում և ջնջում է եկեղեցիներն ու նրանց ֆայլերը. կանչում են api.mjs-ը և scan.mjs-ը։
