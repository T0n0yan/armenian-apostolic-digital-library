import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { create, list, open, putCover, putImage, readFile, removeOldChurches, save, setDeleted, type Store } from "../app/data/workshop.server";

/** D1-ի և R2-ի բավարար նմանակներ՝ իսկական migration-ով։ */
function fake() {
  const sqlite = new DatabaseSync(":memory:"), kept = new Map<string, string>();
  sqlite.exec(readFileSync("migrations/0155_workshop.sql", "utf8"));
  const statement = (sql: string, args: unknown[] = []) => ({
    bind: (...values: unknown[]) => statement(sql, values),
    first: async () => sqlite.prepare(sql).get(...(args as never[])) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...(args as never[])) }),
    run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...(args as never[])).changes) } }),
  });
  const files = {
    put: async (key: string, body: ReadableStream) => { kept.set(key, await new Response(body).text()); },
    get: async (key: string) => { const text = kept.get(key); return text === undefined ? null : { body: new Response(text).body, size: text.length }; },
    list: async ({ prefix }: { prefix: string }) => ({ objects: [...kept.keys()].filter((key) => key.startsWith(prefix)).map((key) => ({ key })), truncated: false }),
    delete: async (keys: string[]) => { for (const key of keys) kept.delete(key); },
  };
  return { store: { db: { prepare: (sql: string) => statement(sql) }, files } as unknown as Store, sqlite, kept };
}
const send = (body: string, type: string) => new Request("https://x/", { method: "POST", body, headers: { "content-type": type, "content-length": String(body.length) } });
const status = (code: number) => (error: unknown) => (error as { status?: number }).status === code;

test("Հին տարբերակը նորի վրա չի գրվում", async () => {
  const { store } = fake(), made = await create(store, { name: "Փորձ", parts: [] });
  assert.equal((await save(store, made.id, { ...made, name: "Առաջին" })).rev, 2);
  await assert.rejects(save(store, made.id, { ...made, name: "Երկրորդ" }), status(409));
  assert.equal((await open(store, made.id)).name, "Առաջին");
  await assert.rejects(save(store, "չկա", made), status(404));
});

test("Պահոցի գաղտնի հասցեն բրաուզերին չի հասնում", async () => {
  const { store, sqlite } = fake(), made = await create(store, { name: "Փորձ" }), { file } = await putImage(store, made.id, send("x", "image/webp"));
  const { folder } = sqlite.prepare("SELECT folder FROM workshop_churches").get() as { folder: string };
  assert.match(folder, /^[0-9a-f]{64}$/u);
  const answer = await readFile(store, made.id, file);
  assert.match(answer.headers.get("cache-control")!, /private/u);
  for (const seen of [made, file, await list(store), [...answer.headers]]) assert.ok(!JSON.stringify(seen).includes(folder));
  await assert.rejects(readFile(store, made.id, "../../search/index.json"), status(404));
  await assert.rejects(putImage(store, made.id, send("<script>", "text/html")), status(400));
});

test("Ջնջվածը վերադառնում է, իսկ 30 օր հետո մաքրվում է միայն ինքը", async () => {
  const { store, sqlite, kept } = fake(), [old, fresh, alive] = await Promise.all(["Հին", "Նոր ջնջված", "Մնացող"].map((name) => create(store, { name })));
  for (const { id } of [old, fresh, alive]) await putCover(store, id, send("c", "image/jpeg"));
  kept.set("places/1/photo.webp", "կայքի նկար");
  await setDeleted(store, old.id, true); await setDeleted(store, fresh.id, true);
  assert.deepEqual((await list(store)).map(({ name }) => name), ["Մնացող"]);
  sqlite.prepare("UPDATE workshop_churches SET deleted_at = ? WHERE id = ?").run(Date.now() - 31 * 86_400_000, old.id);
  await removeOldChurches(store);
  assert.equal(kept.size, 3);
  assert.ok(kept.has("places/1/photo.webp"));
  await assert.rejects(setDeleted(store, old.id, false), status(404));
  await setDeleted(store, fresh.id, false);
  assert.equal((await list(store)).length, 2);
});

// Ինչ է անում այս ֆայլը. ստուգում է արհեստանոցի պահոցը կայքում (app/data/workshop.server.ts)։
