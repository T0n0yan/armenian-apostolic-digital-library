import assert from "node:assert/strict";

import type { Miniflare } from "miniflare";

import { seedCloudLibrary, type TestR2Bucket } from "./cloud-library-seed";
import { applyMigrations, signIn, startWorker } from "./worker-setup";

export const SITE = "https://app.fixture";
export const BOT_TOKEN = "000000000:fixture-token-not-a-secret";
const BRIDGE_SECRET = "fixture_bridge_secret_000000000000000000";

type FetchInit = Parameters<Miniflare["dispatchFetch"]>[1];
type Outbound = (request: Request) => Response | Promise<Response>;

/** Mock նյութի հասցեն՝ ըստ Telegram-ի հաղորդագրության համարի (օր.՝ 101)։ */
export const materialPath = (messageId: number) => `/materials/material_tg_n100900_${messageId}`;

/** Ձևի (form) POST՝ մուտք գործածի cookie-ով, ինչպես բրաուզերն է ուղարկում։ */
export const formPost = (cookie: string, fields: Record<string, string>): FetchInit => ({
  method: "POST", redirect: "manual",
  headers: { cookie, origin: SITE, "content-type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams(fields),
});

/**
 * Կայքի Worker-ը՝ D1/R2-ում լցված mock գրադարանով։ Կայքը աշխատում է միայն D1/R2-ից, ուստի դրսի ամեն
 * կանչ գրվում է `outbound`-ում, և `stop()`-ը վերջում ստուգում է, որ այն դատարկ է։
 * `answerOutbound`՝ դրսի պատասխանը փոխելու համար (դանդաղ սերվեր)։
 */
export async function startLibraryWorker(answerOutbound?: Outbound) {
  const outbound: string[] = [];
  const mf = startWorker({
    bindings: { TELEGRAM_BOT_TOKEN: BOT_TOKEN, TELEGRAM_BRIDGE_SHARED_SECRET: BRIDGE_SECRET },
    outboundService: (request: Request) => {
      const url = new URL(request.url);
      outbound.push(url.pathname + url.search);
      return answerOutbound?.(request) ?? new Response("no bridge", { status: 503 });
    },
  });
  const database = await mf.getD1Database("DB");
  const media = await mf.getR2Bucket("MEDIA");
  await applyMigrations(database);
  await seedCloudLibrary(database, media as unknown as TestR2Bucket);

  const fetch = (path: string, init?: FetchInit) => mf.dispatchFetch(SITE + path, init);
  const withCookie = (cookie?: string): FetchInit => (cookie ? { headers: { cookie } } : undefined);
  return {
    mf, database, media, outbound, fetch,
    /** Էջը՝ կարգավիճակով, header-ներով և HTML-ով։ */
    page: async (path: string, cookie?: string) => {
      const response = await fetch(path, withCookie(cookie));
      return { status: response.status, headers: response.headers, html: await response.text() };
    },
    json: async <T>(path: string, cookie?: string) => (await fetch(path, withCookie(cookie))).json() as Promise<T>,
    /** Միայն կարգավիճակը (պատասխանի մարմինը կարդացվում և բաց է թողնվում)։ */
    status: async (path: string, init?: FetchInit) => {
      const response = await fetch(path, init);
      await response.arrayBuffer();
      return response.status;
    },
    withCookie,
    signIn: (telegramId: number) => signIn(mf, SITE, BOT_TOKEN, telegramId),
    /** Փակում է Worker-ը և ստուգում, որ կայքը դրսից (հին Bridge) ոչինչ չի կանչել։ */
    stop: async () => {
      await mf.dispose();
      assert.deepEqual(outbound, [], "կայքը դրսից ոչինչ չպետք է կանչի");
    },
  };
}

export type LibraryWorker = Awaited<ReturnType<typeof startLibraryWorker>>;

// Ինչ է անում այս ֆայլը. գործարկում է կայքի Worker-ը լցված mock գրադարանով և տալիս կարճ օգնականներ
// (page, json, status, signIn, formPost)։ Կանչում են tests/library-*.test.ts ֆայլերը։
