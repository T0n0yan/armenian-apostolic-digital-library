import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import test, { after, before } from "node:test";

import { Miniflare, convertV4MiniflareOptions } from "miniflare";

// Անձնական չատի (ChatRoom Durable Object) վարքը՝ socket-ով և RPC-ով, իրական build-ով (build/server)։
// Նպատակը. workers/chat-room.ts-ը բաժանելիս ապացուցել, որ նամակները, ֆայլերը և կարգավորումները չեն փոխվում։

type ChatEvent = { type: string; [key: string]: unknown };
type Chat = {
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

let mf: Miniflare;
let room = 0;

before(() => {
  const root = resolve("build/server");
  const modules = readdirSync(root, { recursive: true })
    .filter((path): path is string => typeof path === "string" && path.endsWith(".js"))
    .map((path) => ({ type: "ESModule" as const, path, contents: readFileSync(resolve(root, path), "utf8") }));
  mf = new Miniflare(convertV4MiniflareOptions({
    workers: [{ name: "chat-room", compatibilityDate: "2026-10-06", modules, d1Databases: { DB: "chat-db" }, durableObjects: { CHAT: { className: "ChatRoom", useSQLite: true } } }],
  } as unknown as Parameters<typeof convertV4MiniflareOptions>[0]));
});
after(() => mf.dispose());

/** Ամեն թեստին՝ իր առանձին սենյակը։ */
async function newRoom() {
  const namespace = await mf.getDurableObjectNamespace("CHAT") as unknown as { get(id: unknown): Chat; idFromName(name: string): unknown };
  room += 1;
  return namespace.get(namespace.idFromName(`test-${room}`));
}

async function waitFor<T>(check: () => T | undefined | false, label: string): Promise<T> {
  // Մինչև 10 վայրկյան. բոլոր թեստերը միասին աշխատելիս համակարգիչը ծանրաբեռնված է։
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    const value = check();
    if (value) return value;
    await new Promise((done) => setTimeout(done, 10));
  }
  throw new Error(`չսպասվեց՝ ${label}`);
}

async function connect(chat: Chat, side: "a" | "b", userId: string, where: "chat" | "app" = "chat") {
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

test("չատ. socket-ը բացվում է init-ով, մենյուի համար՝ lite", async () => {
  const chat = await newRoom();
  const owner = await connect(chat, "a", "owner");
  assert.equal(owner.events[0]!.type, "init");
  assert.deepEqual((owner.events[0] as unknown as { messages: unknown[] }).messages, []);
  const lite = await connect(chat, "b", "her", "app");
  assert.equal(lite.events[0]!.type, "lite");
  assert.equal((lite.events[0] as unknown as { unread: number }).unread, 0);
  const wrong = await chat.fetch("http://chat/", { headers: { "X-Chat-Side": "c", "X-Chat-User": "x" } });
  assert.equal(wrong.status, 404);
});

test("չատ. ուղարկել, կրկնել նույն clientId-ով, պատասխանել, կարդալ", async () => {
  const chat = await newRoom();
  const owner = await connect(chat, "a", "owner");
  const her = await connect(chat, "b", "her");
  owner.send({ type: "send", text: "Բարև", clientId: "c1" });
  const first = await her.next("message") as unknown as { message: { id: number; body: string; side: string } };
  assert.equal(first.message.body, "Բարև");
  assert.equal(first.message.side, "a");
  assert.equal(await chat.unread("b"), 1);
  // Նույն clientId-ով երկրորդ անգամ չի պահվում։
  const before = owner.count("message");
  owner.send({ type: "send", text: "Բարև", clientId: "c1" });
  await waitFor(() => owner.count("message") > before, "կրկնված նամակի պատասխան");
  assert.equal(await chat.messageCount(), 1);
  // Պատասխան՝ մեջբերումով։
  her.send({ type: "send", text: "Ողջույն", clientId: "c2", replyTo: first.message.id });
  const reply = await waitFor(() => owner.events.find((event) => event.type === "message" && (event as unknown as { message: { body: string } }).message.body === "Ողջույն"), "պատասխան") as unknown as { message: { replyTo: { id: number; body: string } } };
  assert.equal(reply.message.replyTo.id, first.message.id);
  assert.equal(reply.message.replyTo.body, "Բարև");
  her.send({ type: "read", upTo: 999 });
  const read = await owner.next("read") as unknown as { side: string; upTo: number };
  assert.equal(read.side, "b");
  assert.equal(read.upTo, 2);
  assert.equal(await chat.unread("b"), 0);
  assert.equal(await chat.unread("a"), 1);
});

test("չատ. փոխել և ջնջել՝ միայն իր նամակը", async () => {
  const chat = await newRoom();
  const owner = await connect(chat, "a", "owner");
  const her = await connect(chat, "b", "her");
  owner.send({ type: "send", text: "Առաջին", clientId: "e1" });
  const sent = await her.next("message") as unknown as { message: { id: number } };
  her.send({ type: "edit", id: sent.message.id, text: "Ուրիշինը" });
  her.send({ type: "delete", id: sent.message.id });
  owner.send({ type: "edit", id: sent.message.id, text: "Փոխված" });
  const edited = await her.next("edited") as unknown as { message: { body: string; editedAt: number | null } };
  assert.equal(edited.message.body, "Փոխված");
  assert.ok(edited.message.editedAt);
  assert.equal(owner.count("deleted"), 0, "մյուսի նամակը ջնջել չի կարելի");
  owner.send({ type: "delete", id: sent.message.id });
  const deleted = await her.next("deleted") as unknown as { id: number };
  assert.equal(deleted.id, sent.message.id);
  assert.equal(await chat.messageCount(), 0);
});

test("չատ. «գրում է», կարգավորումներ, շատ արագ ուղարկելու սահման", async () => {
  const chat = await newRoom();
  const owner = await connect(chat, "a", "owner");
  const her = await connect(chat, "b", "her");
  owner.send({ type: "typing" });
  await her.next("typing");
  her.send({ type: "settings", nick: "Արև", font: 999, bgOpacity: 0.3, notifyPresence: true });
  const settings = await her.next("settings") as unknown as { settings: { nick: string; font: number; bgOpacity: number } };
  assert.equal(settings.settings.nick, "Արև");
  assert.ok(settings.settings.font < 999, "տեքստի չափը սահմանափակված է");
  assert.equal(owner.count("settings"), 0, "կարգավորումը միայն իր կողմին է");
  for (let index = 0; index < 22; index += 1) owner.send({ type: "send", text: `n${index}`, clientId: `fast-${index}` });
  const error = await owner.next("error") as unknown as { message: string };
  assert.match(error.message, /Շատ արագ/u);
  assert.equal(await chat.messageCount(), 20);
});

test("չատ. նկար (1 ՄԲ-ից մեծ՝ կտորներով), ֆոն, ֆայլի ջնջում", async () => {
  const chat = await newRoom();
  const owner = await connect(chat, "a", "owner");
  const bytes = new Uint8Array(1_500_000).map((_, index) => index % 251);
  const added = await chat.addFile("a", "image", "image/jpeg", bytes.buffer, { w: 10, h: 20 }, "f1");
  assert.equal(added.message?.kind, "image");
  const again = await chat.addFile("a", "image", "image/jpeg", bytes.buffer, { w: 10, h: 20 }, "f1");
  assert.equal(again.message?.id, added.message?.id, "նույն clientId-ով՝ նույն նամակը");
  const file = await chat.getFile(added.message!.fileId);
  assert.equal(file?.mime, "image/jpeg");
  assert.deepEqual(new Uint8Array(file!.data), bytes);
  await chat.setBackground("b", "image/png", new Uint8Array([1, 2, 3]).buffer);
  assert.deepEqual(new Uint8Array((await chat.getBackground("b"))!.data), new Uint8Array([1, 2, 3]));
  assert.equal(await chat.getBackground("a"), null);
  owner.send({ type: "delete", id: added.message!.id });
  await owner.next("deleted");
  assert.equal(await chat.getFile(added.message!.fileId), null, "ջնջված նամակի ֆայլը չի տրվում");
});

test("չատ. պատմություն (ավելի հին նամակներ) և ամբողջ զրույցի ջնջում", async () => {
  const chat = await newRoom();
  const owner = await connect(chat, "a", "owner");
  const her = await connect(chat, "b", "her");
  for (let index = 0; index < 12; index += 1) {
    owner.send({ type: "send", text: `m${index}`, clientId: `h-${index}` });
    await waitFor(() => owner.count("message") > index, `նամակ ${index}`);
  }
  const fresh = await connect(chat, "a", "owner");
  const init = fresh.events[0] as unknown as { messages: { id: number }[]; hasMore: boolean };
  assert.equal(init.messages.length, 12);
  fresh.send({ type: "history", before: init.messages[3]!.id });
  const history = await fresh.next("history") as unknown as { messages: { body: string }[]; hasMore: boolean };
  assert.deepEqual(history.messages.map((message) => message.body), ["m0", "m1", "m2"]);
  assert.equal(history.hasMore, false);
  her.send({ type: "clear" });
  owner.send({ type: "send", text: "վերջին", clientId: "h-last" });
  await waitFor(() => owner.count("message") >= 13, "նամակ «վերջին»");
  assert.equal(owner.count("cleared"), 0, "ստացողը զրույցը ջնջել չի կարող");
  owner.send({ type: "clear" });
  await her.next("cleared");
  assert.equal(await chat.messageCount(), 0);
});

test("չատ. ստացողի փոփոխություն. նախկինը այլևս նամակ չի ստանում, նորը՝ ստանում է", async () => {
  const chat = await newRoom();
  const owner = await connect(chat, "a", "owner");
  const old = await connect(chat, "b", "old-person");
  const kept = await connect(chat, "b", "new-person");
  await chat.resetRecipient(["new-person"]);
  // Փակման կոդը (4001) Miniflare-ում client-ին չի հասնում, ուստի ստուգում ենք արդյունքը. նախկինը նոր նամակ չի ստանում։
  owner.send({ type: "send", text: "նորին", clientId: "r1" });
  await kept.next("message");
  assert.equal(old.count("message"), 0);
  const { members } = await chat.diagnostics();
  assert.deepEqual(members.map((member) => member.userId).sort(), ["new-person", "owner"]);
});

// Ինչ է անում այս ֆայլը. ստուգում է անձնական չատի սերվերային մասը (workers/chat-room.ts)՝ նամակ, պատասխան,
// կարդալ, փոխել, ջնջել, ֆայլ, ֆոն, պատմություն, ամբողջի ջնջում, ստացողի փոփոխություն։ Աշխատում է `pnpm test`-ով։
