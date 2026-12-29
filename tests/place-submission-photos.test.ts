import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { placeFromSubmission } from "../app/data/places/submissions.server";
import { startLibraryWorker, type LibraryWorker } from "./library-worker";

let site: LibraryWorker;
before(async () => { site = await startLibraryWorker(); });
after(() => site?.stop());

/** Նկարների պահոցի նմանակ. `failAt`-րդ պահելը ձախողվում է։ */
function bucket(keys: string[], failAt = 0) {
  const files = new Map(keys.map((key) => [key, new ArrayBuffer(4)]));
  let puts = 0;
  const fake = {
    get: async (key: string) => files.has(key) ? { httpMetadata: { contentType: "image/jpeg" }, arrayBuffer: async () => files.get(key)! } : null,
    put: async (key: string, body: ArrayBuffer) => { if (++puts === failAt) throw new Error("R2"); files.set(key, body); },
    delete: async (list: string | string[]) => { for (const key of [list].flat()) files.delete(key); },
  };
  return { files, r2: fake as unknown as R2Bucket };
}

async function submission(id: number, keys: string[]) {
  await site.database.prepare(`INSERT INTO place_submissions (id, telegram_id, source, sender_name, place_name, kind, latitude, longitude, photos_json, submitted_at)
    VALUES (?, 0, 'web', 'Անի', 'Փորձնական', 'church', 40.1, 44.2, ?, '2026-12-01T00:00:00Z')`).bind(id, JSON.stringify(keys.map((key) => `r2:${key}`))).run();
}
const status = async (id: number) => (await site.database.prepare("SELECT status FROM place_submissions WHERE id = ?").bind(id).first<{ status: string }>())?.status;

test("կես ճանապարհի սխալը ընթերցողի նկարները չի ջնջում", async () => {
  const keys = ["submissions/901/a.jpg", "submissions/901/b.jpg"];
  await submission(901, keys);
  const { files, r2 } = bucket(keys, 2);
  await assert.rejects(placeFromSubmission(site.database as unknown as D1Database, r2, "", 901, "Փորձնական"));
  assert.equal(await status(901), "open");
  for (const key of keys) assert.ok(files.has(key), key);
});

test("հաջողությունից հետո նկարները տեղի տակ են, բնօրինակները՝ ջնջված", async () => {
  const keys = ["submissions/902/a.jpg", "submissions/902/b.jpg"];
  await submission(902, keys);
  const { files, r2 } = bucket(keys);
  assert.ok(await placeFromSubmission(site.database as unknown as D1Database, r2, "", 902, "Փորձնական երկու"));
  assert.equal(await status(902), "used");
  assert.deepEqual([...files.keys()].map((key) => key.split("/")[0]), ["places", "places"]);
});

// Ինչ է անում այս ֆայլը. ստուգում է, որ ընթերցողի ուղարկած նկարները չեն կորչում, եթե տեղ ստեղծելիս սխալ լինի։
