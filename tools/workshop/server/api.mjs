// Արհեստանոցի հարցումները՝ եկեղեցիներ, ֆայլեր, սկան, պատրաստի մոդել։
import { createReadStream, createWriteStream, existsSync } from "node:fs";
import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { run } from "./paths.mjs";
import { openPhone, phoneState } from "./phone.mjs";
import { jobOf, ready, start, stop, taken } from "./scan.mjs";
import { create, folder, freeName, inside, kindOf, list, media, read, Refuse, remove, removeMedia, save, SPACES } from "./store.mjs";

const TYPES = { ".glb": "model/gltf-binary", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png" };
export const send = (res, status, body, headers = {}) => { res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }); res.end(JSON.stringify(body)); };

async function body(req, limit = 24 * 1024 ** 2) {
  const parts = []; let size = 0;
  for await (const part of req) { size += part.length; if (size > limit) throw new Refuse(413, "Շատ մեծ է"); parts.push(part); }
  return Buffer.concat(parts);
}
const json = async (req) => { try { return JSON.parse((await body(req)).toString("utf8") || "{}"); } catch (error) { if (error instanceof Refuse) throw error; throw new Refuse(400, "Սխալ տվյալ"); } };

/** Մեծ ֆայլը գրվում է կտոր-կտոր. կիսատ մնացածը չի պահվում։ */
async function receive(req, dir, raw) {
  const name = await freeName(dir, raw), temp = join(dir, `.${name}.part`);
  try { await pipeline(req, createWriteStream(temp)); await rename(temp, join(dir, name)); } catch (error) { await rm(temp, { force: true }); throw error; }
  return name;
}

async function picture(req, id, raw) {
  if (kindOf(raw) !== "photo") throw new Refuse(400, "Սա նկար չէ");
  const dir = inside(id, "images"), name = await receive(req, dir, raw), jpg = `${Date.now()}.jpg`;
  try {
    await run("/usr/bin/sips", ["-s", "format", "jpeg", "-s", "formatOptions", "85", "-Z", "2048", join(dir, name), "--out", join(dir, jpg)]);
    const { stdout } = await run("/usr/bin/sips", ["-g", "pixelWidth", "-g", "pixelHeight", join(dir, jpg)]);
    const [w, h] = [...stdout.matchAll(/pixel(?:Width|Height): (\d+)/gu)].map((found) => Number(found[1]));
    return { file: `images/${jpg}`, ratio: h / w };
  } catch { throw new Refuse(400, "Նկարը չբացվեց"); } finally { await rm(join(dir, name), { force: true }); }
}

async function file(res, id, path) {
  const full = inside(id, path), type = TYPES[extname(full).toLowerCase()];
  if (!type || !existsSync(full)) throw new Refuse(404, "Ֆայլը չկա");
  res.writeHead(200, { "content-type": type, "content-length": (await stat(full)).size, "cache-control": "private, max-age=3600" });
  createReadStream(full).pipe(res);
}

async function church(req, res, id, rest, query, local) {
  const what = `${req.method} ${rest[0] ?? ""}`;
  if (what === "GET ") return send(res, 200, await read(id));
  if (what === "PUT ") return send(res, 200, { rev: (await save(id, await json(req))).rev });
  if (what === "DELETE ") { stop(id); await remove(id); return send(res, 200, {}); }
  if (what === "GET rev") return send(res, 200, { rev: (await read(id)).rev });
  if (what === "GET file") return file(res, id, rest.slice(1).join("/"));
  await read(id);
  const space = query.get("space"), name = query.get("name") ?? "";
  if (what.endsWith(" media") && req.method !== "GET" && !SPACES.includes(space)) throw new Refuse(400, "Դո՞ւրս, թե՞ ներս");
  if (what === "GET media") return send(res, 200, { items: await media(id) });
  if (what === "POST media") {
    if (!kindOf(name)) throw new Refuse(400, "Սա ո՛չ վիդեո է, ո՛չ նկար");
    return send(res, 200, { name: await receive(req, inside(id, "media", space), name) });
  }
  if (what === "DELETE media") { await removeMedia(id, space, name); return send(res, 200, {}); }
  if (what === "GET job") return send(res, 200, { ...jobOf(id), ready: await ready(id) });
  if (what === "DELETE ready" && SPACES.includes(space)) { await taken(id, space); return send(res, 200, {}); }
  if (what === "POST scan") {
    const input = await json(req);
    if (!SPACES.includes(input.space)) throw new Refuse(400, "Դո՞ւրս, թե՞ ներս");
    return send(res, 200, await start(id, input.space, input.quality));
  }
  if (what === "POST stop") { stop(id); return send(res, 200, {}); }
  if (what === "POST scan-file") {
    if (!SPACES.includes(space)) throw new Refuse(400, "Դո՞ւրս, թե՞ ներս");
    return send(res, 200, { file: `scan/${await receive(req, inside(id, "scan"), `${space}-${Date.now()}.glb`)}` });
  }
  if (what === "POST image") return send(res, 200, await picture(req, id, name));
  if (what === "POST cover") { await writeFile(join(folder(id), "cover.jpg"), await body(req, 3 * 1024 ** 2)); return send(res, 200, {}); }
  if (what === "POST export") {
    if (!SPACES.includes(space)) throw new Refuse(400, "Դո՞ւրս, թե՞ ներս");
    const data = await body(req, 200 * 1024 ** 2), dir = inside(id, "export");
    if (data.subarray(0, 4).toString() !== "glTF") throw new Refuse(400, "Մոդելը սխալ է");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, `${space}.glb`), data);
    return send(res, 200, { file: `export/${space}.glb`, size: data.length });
  }
  if (what === "POST show" && local) { await run("/usr/bin/open", [inside(id, SPACES.includes(space) && existsSync(inside(id, "export")) ? "export" : ".") ]); return send(res, 200, {}); }
  throw new Refuse(404, "Չկա");
}

/** `local`՝ հարցումը հենց այս Mac-ից է. հեռախոսը Mac-ում պատուհան չի բացում և կապ չի միացնում։ */
export async function api(req, res, url, local) {
  try {
    // Ուրիշ կայքը բրաուզերով այստեղ բան չփոխի. այս վերնագիրը դնում է միայն մեր էջը
    if (req.method !== "GET" && req.headers["x-workshop"] !== "1") throw new Refuse(403, "Մերժված է");
    const [, , top, id, ...rest] = url.pathname.split("/").map(decodeURIComponent);
    if (top === "churches" && !id) return req.method === "POST" ? send(res, 200, await create(await json(req))) : send(res, 200, await list());
    if (top === "churches") return await church(req, res, id, rest, url.searchParams, local);
    if (top === "phone" && local) return send(res, 200, req.method === "POST" ? await openPhone() : phoneState());
    if (top === "me") return send(res, 200, { local });
    throw new Refuse(404, "Չկա");
  } catch (error) {
    if (!(error instanceof Refuse)) console.error("[api]", error);
    if (!res.headersSent) send(res, error.status ?? 500, { error: error instanceof Refuse ? error.message : "Ինչ-որ բան չստացվեց։ Փորձիր նորից։" }); else res.destroy();
  }
}
export const cover = async (res, id) => { try { const data = await readFile(join(folder(id), "cover.jpg")); res.writeHead(200, { "content-type": "image/jpeg", "cache-control": "no-cache" }); res.end(data); } catch { res.writeHead(404); res.end(); } };

// Ինչ է անում այս ֆայլը. պատասխանում է էջի հարցումներին (/api/…). կանչում է site.mjs-ը։
