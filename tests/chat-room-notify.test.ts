import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import type { Miniflare } from "miniflare";

import { connect, newRoom, startMiniflare, waitFor } from "./chat-room-setup";

// Անձնական չատի լուռ ծանուցումները Telegram-ով (workers/chat-room/notify.ts)։ Telegram-ը իսկական չէ.
// դրսի բոլոր կանչերը բռնում է outboundService-ը, և մենք ստուգում ենք, թե ինչ կուղարկվեր։

type Call = { method: string; body: Record<string, unknown> };
const calls: Call[] = [];
let nextId = 100;
let mf: Miniflare;

before(async () => {
  mf = startMiniflare({
    bindings: { TELEGRAM_BOT_TOKEN: "test-token", PUBLIC_URL: "https://example.test/" },
    outboundService: async (request: Request) => {
      const method = new URL(request.url).pathname.split("/").pop() ?? "";
      calls.push({ method, body: await request.json() as Record<string, unknown> });
      nextId += 1;
      return Response.json({ ok: true, result: { message_id: nextId } });
    },
  });
  const db = await mf.getD1Database("DB");
  await db.exec("CREATE TABLE app_users (id TEXT PRIMARY KEY, telegram_id TEXT)");
  await db.exec("CREATE TABLE site_settings (key TEXT PRIMARY KEY, value TEXT)");
  await db.exec("INSERT INTO app_users (id, telegram_id) VALUES ('owner', '111'), ('her', '222')");
});
after(() => mf.dispose());

const sent = (text: string) => calls.filter((call) => call.method === "sendMessage" && call.body.text === text);

test("ծանուցում. «Նա կայքում է», մեկ «Նոր ծանուցում» մինչև կարդալը, կարդալուց հետո՝ ջնջում", async () => {
  const chat = await newRoom(mf);
  const owner = await connect(chat, "a", "owner", "app");
  const her = await connect(chat, "b", "her");

  // Նա եկավ. տիրոջը (111)՝ լուռ, առանց անվան, գլխավոր էջի կոճակով (չատը փակ է)։
  const presence = await waitFor(() => sent("🟢 Նա հիմա կայքում է")[0], "ներկայության ծանուցում");
  assert.deepEqual(presence.body, {
    chat_id: 111, text: "🟢 Նա հիմա կայքում է", disable_notification: true, protect_content: true,
    reply_markup: { inline_keyboard: [[{ text: "Բացել", web_app: { url: "https://example.test/" } }]] },
  });

  // Նա գրեց, տերը չատում չէ. մեկ ծանուցում, երկրորդ նամակը նորը չի ուղարկում։
  her.send({ type: "send", text: "բարև", clientId: "n1" });
  const notice = await waitFor(() => sent("🔔 Նոր ծանուցում")[0], "նոր ծանուցում");
  assert.deepEqual(notice.body, {
    chat_id: 111, text: "🔔 Նոր ծանուցում", disable_notification: true, protect_content: true,
    reply_markup: { inline_keyboard: [[{ text: "Բացել", web_app: { url: "https://example.test/namak" } }]] },
  });
  her.send({ type: "send", text: "երկրորդ", clientId: "n2" });
  await waitFor(() => owner.count("message") >= 2, "երկու նամակ");
  assert.equal(sent("🔔 Նոր ծանուցում").length, 1);

  // Տերը կարդաց. Telegram-ի ծանուցումը ջնջվում է։
  const noticeId = calls.indexOf(notice) + 1 + 100;
  owner.send({ type: "read", upTo: 2 });
  const removed = await waitFor(() => calls.find((call) => call.method === "deleteMessage" && call.body.message_id === noticeId), "ծանուցման ջնջում");
  assert.deepEqual(removed.body, { chat_id: 111, message_id: noticeId });
  assert.equal(sent("🔔 Նոր ծանուցում").filter((call) => call.body.chat_id === 222).length, 0, "նրան ծանուցում չի գնում");
});

// Ինչ է անում այս ֆայլը. ստուգում է անձնական չատի Telegram ծանուցումները (ինչ, ում, երբ և երբ է ջնջվում)
// առանց իսկական Telegram-ի։ Աշխատում է `pnpm test`-ով։
