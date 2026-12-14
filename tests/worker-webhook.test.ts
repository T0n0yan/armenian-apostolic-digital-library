import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";

import { applyMigrations, startWorker } from "./worker-setup";

// Ա4. Telegram-ի webhook-ը (/telegram/webhook)՝ միայն ճիշտ գաղտնի header-ով։ Ուրիշը (ով գիտի հասցեն)
// չի կարող բոտի անունից պատասխաններ ուղարկել կամ համաժամեցում սկսել։

const BOT_TOKEN = "000000000:fixture-token-not-a-secret";
// Նույն հաշվարկը, ինչ app/data/telegram-bot-replies.server.ts-ի webhookSecret-ը։
const SECRET = createHash("sha256").update(`library-webhook:${BOT_TOKEN}`).digest("hex").slice(0, 48);

test("webhook. առանց կամ սխալ secret-ով՝ 403, ճիշտով՝ 200", async (context) => {
  const outbound: string[] = [];
  const mf = startWorker({
    bindings: { TELEGRAM_BOT_TOKEN: BOT_TOKEN },
    outboundService: (request: Request) => {
      outbound.push(new URL(request.url).pathname);
      return Response.json({ ok: true, result: {} });
    },
  });
  context.after(() => mf.dispose());
  await applyMigrations(await mf.getD1Database("DB"));

  const post = (headers: Record<string, string>) => mf.dispatchFetch("https://app.fixture/telegram/webhook", {
    method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify({ update_id: 1 }),
  });
  const missing = await post({});
  assert.equal(missing.status, 403);
  await missing.arrayBuffer();
  const wrong = await post({ "X-Telegram-Bot-Api-Secret-Token": "x".repeat(48) });
  assert.equal(wrong.status, 403);
  await wrong.arrayBuffer();
  assert.deepEqual(outbound, [], "մերժված կանչը Telegram-ին ոչինչ չի ուղարկում");

  const right = await post({ "X-Telegram-Bot-Api-Secret-Token": SECRET });
  assert.equal(right.status, 200);
  await right.arrayBuffer();
});

test("webhook. առանց բոտի token-ի՝ միշտ 403", async (context) => {
  const mf = startWorker();
  context.after(() => mf.dispose());
  const response = await mf.dispatchFetch("https://app.fixture/telegram/webhook", {
    method: "POST", headers: { "content-type": "application/json", "X-Telegram-Bot-Api-Secret-Token": SECRET }, body: "{}",
  });
  assert.equal(response.status, 403);
  await response.arrayBuffer();
});

// Ինչ է անում այս ֆայլը. ստուգում է, որ Telegram-ի webhook-ը մերժում է առանց ճիշտ գաղտնի header-ի կանչերը (Ա4)։
// Աշխատում է `pnpm test`-ով։
