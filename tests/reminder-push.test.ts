import assert from "node:assert/strict";
import test from "node:test";

import { sendDueReminders } from "../app/data/reminders/send.server";
import { validPushKeys } from "../app/utils/push-endpoint";

const keys = { publicKey: "k", privateJwk: {}, subject: "mailto:a@example.com" };

/** Բազա՝ մեկ ժամն անցած հիշեցումով, որի բրաուզերի push բանալիները փչացած են։ */
function databaseWithBrokenPush() {
  const done: string[] = [];
  const answer = (sql: string) => ({
    all: async () => ({ results: sql.includes("FROM push_subscriptions")
      ? [{ endpoint: "https://fcm.googleapis.com/fcm/send/x", p256dh: "broken", auth: "broken" }]
      : [{ user_id: "google:1", telegram_id: "google:1", chat_id: "-100", message_id: 7, title: "Սաղմոս 1", category_name: "Սաղմոսներ", question: null }] }),
    first: async () => ({ remind_at: "2026-01-01T00:00:00.000Z", repeat: "none", snoozed_until: null }),
    run: async () => { done.push(sql.trim().split(/\s+/u).slice(0, 3).join(" ")); return { meta: { changes: 1 } }; },
  });
  return { done, database: { prepare: (sql: string) => ({ ...answer(sql), bind: () => answer(sql) }) } as unknown as D1Database };
}

test("մեկ սարքի փչացած push բանալին չի կանգնեցնում մյուսների հիշեցումները", async () => {
  const { database, done } = databaseWithBrokenPush();
  assert.deepEqual(await sendDueReminders(database, { token: null, publicUrl: "https://apostolic.am", pushKeys: keys }), { remaining: false });
  assert.ok(done.includes("DELETE FROM reading_reminders"), "հիշեցումը պետք է ավարտված լինի");
});

test("push բանալիները ստուգվում են պահելուց առաջ", () => {
  const point = Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 1)]).toString("base64url");
  assert.equal(validPushKeys(point, Buffer.alloc(16, 1).toString("base64url")), true);
  assert.equal(validPushKeys("broken", "broken"), false);
  assert.equal(validPushKeys("ա".repeat(20), Buffer.alloc(16).toString("base64url")), false);
});

// Ինչ է անում այս ֆայլը. ստուգում է, որ հիշեցումների ուղարկումը չի կանգնում մեկ սարքի սխալից (data/reminders/send.server.ts, utils/push-endpoint.ts)։
