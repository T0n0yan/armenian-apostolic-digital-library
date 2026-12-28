import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

import { applyMigrations, startWorker } from "./worker-setup";

// Սերվերի կոդը կարդում է Cloudflare-ի env-ը. այս թեստում այն դատարկ է։
registerHooks({
  resolve: (name, context, next) => name === "cloudflare:workers"
    ? { url: "data:text/javascript,export const env = {}; export const waitUntil = () => {};", shortCircuit: true, format: "module" } : next(name, context),
});

const COUNT = 130;

test("«Պահվածներ»-ը շատ նյութով տեղավորվում է Cloudflare-ի 50 հարցման սահմանում", async (context) => {
  const { listSavedMaterials } = await import("../app/data/saved-materials/store.server");
  const mf = startWorker();
  context.after(() => mf.dispose());
  const db = await mf.getD1Database("DB") as unknown as D1Database;
  await applyMigrations(db);
  await db.prepare("INSERT INTO app_users (id, telegram_id, display_name) VALUES ('telegram:1', '1', 'Ընթերցող')").run();
  await db.prepare("INSERT INTO library_sources (chat_id, title, source_type) VALUES ('-100', 'Խումբ', 'supergroup')").run();
  await db.prepare("INSERT INTO library_topics (id, chat_id, topic_id, slug, title, status) VALUES ('t', '-100', 1, 'aghotqner', 'Աղոթքներ', 'open')").run();
  const rows = Array.from({ length: COUNT }, (_, index) => index + 1);
  await db.batch(rows.flatMap((id) => [
    ...(id === 7 ? [] : [db.prepare(`INSERT INTO library_materials (chat_id, message_id, material_id, topic_key, topic_id, constituent_message_ids_json, content_type, title, telegram_url, sync_state, content_hash, source_revision, synced_at)
      VALUES ('-100', ?, ?, 't', 1, ?, 'text', ?, 'https://t.me/x', 'ready', '${"a".repeat(64)}', '1', '2026-01-01')`).bind(id, `telegram_x_${id}`, `[${id}]`, `Նյութ ${id}`)]),
    db.prepare("INSERT INTO saved_materials (user_id, chat_id, message_id, personal_note, personal_note_search, saved_at) VALUES ('telegram:1', '-100', ?, '', '', ?)").bind(id, new Date(id * 1000).toISOString()),
  ]));

  let queries = 0;
  const originals = new WeakMap<object, D1PreparedStatement>();
  const wrap = (statement: D1PreparedStatement): D1PreparedStatement => {
    const wrapped = {
      bind: (...values: unknown[]) => wrap(statement.bind(...values)),
      all: () => { queries += 1; return statement.all(); },
      first: () => { queries += 1; return statement.first(); },
      run: () => { queries += 1; return statement.run(); },
    } as unknown as D1PreparedStatement;
    originals.set(wrapped, statement);
    return wrapped;
  };
  const counted = {
    prepare: (sql: string) => wrap(db.prepare(sql)),
    batch: (statements: D1PreparedStatement[]) => { queries += 1; return db.batch(statements.map((one) => originals.get(one)!)); },
  } as unknown as D1Database;

  const saved = await listSavedMaterials(counted, "telegram:1");
  assert.equal(saved.length, COUNT);
  assert.equal(saved[0].title, `Նյութ ${COUNT}`, "վերջին պահվածը՝ առաջինը");
  assert.equal(saved.find((item) => item.unavailable)?.id, saved[COUNT - 7].id, "ջնջված նյութը մնում է իր տեղում");
  assert.equal(saved.filter((item) => item.unavailable).length, 1);
  assert.ok(queries <= 10, `հարցումներ՝ ${queries}`);
});

// Ինչ է անում այս ֆայլը. ստուգում է, որ պահված շատ նյութերի ցանկը քիչ հարցումով է բեռնվում (data/cloud-posts.server.ts)։
