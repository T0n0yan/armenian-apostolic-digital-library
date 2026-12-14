import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { Miniflare, convertV4MiniflareOptions } from "miniflare";

export type ChatEvent = { type: string; [key: string]: unknown };
export type Chat = {
  unread(side: "a" | "b"): Promise<number>;
  messageCount(): Promise<number>;
  diagnostics(): Promise<{ members: { userId: string; side: string }[]; statusB: string; seenB: number | null; presenceNotify: boolean }>;
  addFile(side: "a" | "b", kind: "image" | "audio", mime: string, data: ArrayBuffer, meta: object, clientId: string, replyTo?: number | null): Promise<{ message?: { id: number; kind: string; fileId: number }; error?: string }>;
  getFile(id: number): Promise<{ mime: string; data: ArrayBuffer } | null>;
  setBackground(side: "a" | "b", mime: string, data: ArrayBuffer): Promise<{ background: number }>;
  getBackground(side: "a" | "b"): Promise<{ mime: string; data: ArrayBuffer } | null>;
  resetRecipient(keepIds: string[]): Promise<void>;
  fetch(url: string, init: RequestInit): Promise<Response & { webSocket: WebSocket | null }>;
};

let room = 0;

/** Miniflare՝ իրական build-ով (build/server)։ extra՝ լրացուցիչ bindings կամ outboundService (դրսի fetch-ը բռնելու համար)։ */
export function startMiniflare(extra: Record<string, unknown> = {}) {
  const root = resolve("build/server");
  const modules = readdirSync(root, { recursive: true })
    .filter((path): path is string => typeof path === "string" && path.endsWith(".js"))
    .map((path) => ({ type: "ESModule" as const, path, contents: readFileSync(resolve(root, path), "utf8") }));
  return new Miniflare(convertV4MiniflareOptions({
    workers: [{ name: "chat-room", compatibilityDate: "2026-10-06", modules, d1Databases: { DB: "chat-db" }, durableObjects: { CHAT: { className: "ChatRoom", useSQLite: true } }, ...extra }],
  } as unknown as Parameters<typeof convertV4MiniflareOptions>[0]));
}

/** Ամեն թեստին՝ իր առանձին սենյակը։ */
export async function newRoom(mf: Miniflare) {
  const namespace = await mf.getDurableObjectNamespace("CHAT") as unknown as { get(id: unknown): Chat; idFromName(name: string): unknown };
  room += 1;
  return namespace.get(namespace.idFromName(`test-${room}`));
}

export async function waitFor<T>(check: () => T | undefined | false, label: string): Promise<T> {
  // Մինչև 10 վայրկյան. բոլոր թեստերը միասին աշխատելիս համակարգիչը ծանրաբեռնված է։
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    const value = check();
    if (value) return value;
    await new Promise((done) => setTimeout(done, 10));
  }
  throw new Error(`չսպասվեց՝ ${label}`);
}

export async function connect(chat: Chat, side: "a" | "b", userId: string, where: "chat" | "app" = "chat") {
  const response = await chat.fetch("http://chat/", {
    headers: { Upgrade: "websocket", "X-Chat-Side": side, "X-Chat-User": userId, "X-Chat-Where": where, "X-Chat-Name": encodeURIComponent(side === "a" ? "Տեր" : "Նա") },
  });
  assert.equal(response.status, 101);
  const socket = response.webSocket! as WebSocket & { accept(): void };
  socket.accept();
  const events: ChatEvent[] = [];
  socket.addEventListener("message", (event) => events.push(JSON.parse(String(event.data)) as ChatEvent));
  await waitFor(() => events.length > 0, "առաջին իրադարձություն");
  return {
    events,
    send: (event: object) => socket.send(JSON.stringify(event)),
    next: (type: string, from = 0) => waitFor(() => events.slice(from).find((event) => event.type === type), type),
    count: (type: string) => events.filter((event) => event.type === type).length,
  };
}

// Ինչ է անում այս ֆայլը. անձնական չատի թեստերի ընդհանուր մասը՝ Miniflare-ի գործարկում, նոր սենյակ, socket-ով միանալ, սպասել։
// Կանչում են tests/chat-room*.test.ts-ները։
