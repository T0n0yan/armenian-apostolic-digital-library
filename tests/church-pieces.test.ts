import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { MOST_PIECES, readPieces, type PieceSet } from "../app/church3d/pieces";
import { CHURCH_TYPES } from "../app/church3d/types";
import { applyMigrations, signIn, startWorker } from "./worker-setup";

const BOT_TOKEN = "000000000:fixture-token-not-a-secret";
const SITE = "https://app.fixture";
const stone = { kind: "khachkar", x: 1, y: 2, z: 0, a: 90, w: 0.9, h: 2 };

test("ամեն եկեղեցի ունի խաչքարերի գույներ, և սկզբնական ցանկերը ճիշտ են", () => {
  const files = readdirSync("app/church3d/pieces");
  for (const { id } of CHURCH_TYPES) assert.ok(files.includes(`${id}.json`), id);
  for (const file of files) {
    const { pieces } = JSON.parse(readFileSync(`app/church3d/pieces/${file}`, "utf8")) as PieceSet;
    assert.deepEqual(readPieces(pieces), pieces, file);
  }
});

test("սխալ քարը չի ընդունվում", () => {
  assert.equal(readPieces("x"), null);
  assert.equal(readPieces([null]), null);
  assert.equal(readPieces([{ ...stone, kind: "toString" }]), null);
  assert.equal(readPieces([{ ...stone, x: 1e9 }]), null);
  assert.equal(readPieces([{ ...stone, h: undefined }]), null);
  assert.equal(readPieces(Array(MOST_PIECES + 1).fill(stone)), null);
  assert.deepEqual(readPieces([{ ...stone, extra: "<b>" }]), [stone]);
});

test("խաչքարերը պահում է միայն գլխավոր ադմինը", async (context) => {
  const mf = startWorker({ bindings: { TELEGRAM_BOT_TOKEN: BOT_TOKEN }, outboundService: () => new Response("offline", { status: 503 }) });
  context.after(() => mf.dispose());
  const db = await mf.getD1Database("DB");
  await applyMigrations(db);
  const read = async () => (await (await mf.dispatchFetch(`${SITE}/api/church-pieces?church=tatevi`)).json() as { pieces: unknown }).pieces;
  const save = async (body: unknown, headers: Record<string, string> = {}) => {
    const response = await mf.dispatchFetch(`${SITE}/api/church-pieces`, { method: "POST", headers: { origin: SITE, "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
    await response.arrayBuffer();
    return response.status;
  };
  const body = { church: "tatevi", pieces: [stone] };

  assert.ok([401, 403].includes(await save(body)));
  const cookie = await signIn(mf, SITE, BOT_TOKEN, 70201);
  assert.equal(await save(body, { cookie }), 403); // սովորական ընթերցող
  const { id } = (await db.prepare("SELECT id FROM app_users LIMIT 1").first<{ id: string }>())!;
  await db.prepare("UPDATE app_users SET role = 'admin' WHERE id = ?").bind(id).run();
  await db.prepare("INSERT INTO admin_access (user_id, owner, permissions) VALUES (?, 0, ?)").bind(id, JSON.stringify(["places"])).run();
  assert.equal(await save(body, { cookie }), 403); // ադմին, բայց ոչ գլխավոր
  assert.equal(await read(), null);

  await db.prepare("UPDATE admin_access SET owner = 1 WHERE user_id = ?").bind(id).run();
  assert.ok([400, 403].includes(await save(body, { cookie, origin: "https://evil.example" })));
  assert.equal(await save({ church: "չկա", pieces: [] }, { cookie }), 400);
  assert.equal(await save({ church: "tatevi", pieces: [{ kind: "x" }] }, { cookie }), 400);
  assert.equal(await save(body, { cookie }), 200);
  assert.deepEqual(await read(), [stone]);
  assert.equal(await save({ church: "tatevi", pieces: [] }, { cookie }), 200);
  assert.deepEqual(await read(), []); // բոլորը ջնջած՝ դատարկ է, ոչ թե սկզբնականը
  assert.equal(await save({ church: "tatevi", pieces: null }, { cookie }), 200);
  assert.equal(await read(), null);
});

// Ինչ է անում այս ֆայլը. ստուգում է շարժվող խաչքարերի ցանկերը և /api/church-pieces-ի իրավունքները։
