import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import type { TestR2Bucket } from "./cloud-library-seed";
import { startLibraryWorker, type LibraryWorker } from "./library-worker";

const VIDEO = "/media/-100900/106/0";
let site: LibraryWorker;
before(async () => { site = await startLibraryWorker(); });
after(() => site?.stop());

/** Մեդիայի հատված՝ `Range` header-ով, ինչպես բրաուզերի video/audio-ն է խնդրում։ */
const range = (value: string) => site.fetch(VIDEO, { headers: { range: value } });

test("մեդիա. Range, HEAD, սխալ հատված և անհայտ խումբ", async () => {
  const part = await range("bytes=2048-4095");
  assert.equal(part.status, 206);
  assert.equal(part.headers.get("content-length"), "2048");
  assert.equal((await part.arrayBuffer()).byteLength, 2048);
  const head = await site.fetch(VIDEO, { method: "HEAD" });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("content-length"), "16384");
  const outside = await range("bytes=999999-1000000");
  assert.equal(outside.status, 416);
  assert.equal(outside.headers.get("content-range"), "bytes */16384");
  await outside.arrayBuffer();
  assert.equal(await site.status("/media/-100999/106/0"), 404);
});

test("մեծ վիդեո. բրաուզերի հաջորդական հատվածները, վերջից հատվածը և ընդհատված ներբեռնումը", async () => {
  const boundary = 2 * 1024 * 1024;
  const video = new Uint8Array(boundary + 65_536).map((_, index) => index % 251);
  const size = video.byteLength;
  await (site.media as unknown as TestR2Bucket).put("fixtures/106/0/original.bin", video, { httpMetadata: { contentType: "video/mp4" } });

  const initial = await range("bytes=0-");
  assert.equal(initial.status, 206);
  assert.equal(initial.headers.get("content-range"), `bytes 0-${size - 1}/${size}`);
  assert.equal(initial.headers.get("content-length"), String(size));
  assert.equal(initial.headers.get("content-encoding"), null);
  assert.deepEqual(new Uint8Array(await initial.arrayBuffer()), video);

  const followup = await range(`bytes=${boundary}-`);
  assert.equal(followup.status, 206);
  assert.equal(followup.headers.get("content-range"), `bytes ${boundary}-${size - 1}/${size}`);
  assert.equal(followup.headers.get("content-length"), "65536");
  assert.equal((await followup.arrayBuffer()).byteLength, 65_536);

  const suffix = await range("bytes=-32768");
  assert.equal(suffix.status, 206);
  assert.equal(suffix.headers.get("content-range"), `bytes ${size - 32_768}-${size - 1}/${size}`);
  assert.equal((await suffix.arrayBuffer()).byteLength, 32_768);
  assert.equal(await site.status(VIDEO, { headers: { range: "bytes=0-10,20-30" } }), 416, "մի քանի հատված միասին չենք տալիս");

  // Բրաուզերը կիսատ թողեց ներբեռնումը. հաջորդ հարցումը պիտի աշխատի։
  const reader = (await range("bytes=0-")).body!.getReader();
  await reader.read();
  await reader.cancel();
  const afterCancel = await range("bytes=4096-8191");
  assert.equal(afterCancel.status, 206);
  assert.deepEqual(new Uint8Array(await afterCancel.arrayBuffer()), video.slice(4096, 8192));
});

// Ինչ է անում այս ֆայլը. Miniflare-ով ստուգում է մեդիայի տրամադրումը R2-ից (/media/...). Range, HEAD,
// 416 սխալներ և ընդհատված ներբեռնում։ Worker-ը՝ tests/library-worker.ts։ Աշխատում է `pnpm test`-ով։
