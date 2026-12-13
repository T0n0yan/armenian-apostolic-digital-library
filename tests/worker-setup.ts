import { createHmac } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { Miniflare, convertV4MiniflareOptions } from "miniflare";

const ROOT = resolve(import.meta.dirname, "..");

/** «;»-ով բաժանված մասերը՝ trigger-ի BEGIN…END մարմինը մեկ statement (wrangler-ը նույնն է անում)։ */
function joinTriggerBodies(statements: string[], part: string) {
  const last = statements.at(-1);
  if (last !== undefined && /\bCREATE\s+TRIGGER\b/iu.test(last) && !/\bEND\s*$/iu.test(last)) statements[statements.length - 1] = `${last};${part}`;
  else statements.push(part);
  return statements;
}

/** Բոլոր migration-ները հերթով, ինչպես wrangler-ը (մեկնաբանությունները հանված)։ */
export async function applyMigrations(database: { prepare(query: string): { run(): Promise<unknown> } }) {
  for (const migration of readdirSync(resolve(ROOT, "migrations")).filter((name) => name.endsWith(".sql")).sort()) {
    const statements = readFileSync(resolve(ROOT, "migrations", migration), "utf8")
      .replace(/^\s*--.*$/gmu, "").split(";").reduce(joinTriggerBodies, [] as string[]).map((statement) => statement.trim()).filter(Boolean);
    for (const statement of statements) await database.prepare(statement).run();
  }
}

/** Կայքի ամբողջ Worker-ը (build/server)՝ D1-ով և R2-ով։ extra՝ bindings, outboundService և այլն։ */
export function startWorker(extra: Record<string, unknown> = {}) {
  const root = resolve(ROOT, "build/server");
  const modules = readdirSync(root, { recursive: true })
    .filter((path): path is string => typeof path === "string" && path.endsWith(".js"))
    .map((path) => ({ type: "ESModule" as const, path, contents: readFileSync(resolve(root, path), "utf8") }));
  return new Miniflare(convertV4MiniflareOptions({
    workers: [{ name: "worker-fixture", compatibilityDate: "2026-10-06", modules, d1Databases: { DB: "fixture-db" }, r2Buckets: { MEDIA: "fixture-media" }, ...extra }],
  } as unknown as Parameters<typeof convertV4MiniflareOptions>[0]));
}

/** Mini App-ի initData՝ ստորագրված բոտի token-ով, ինչպես Telegram-ն է անում (մուտքի թեստերի համար)։ */
export function telegramInitData(botToken: string, user: object, authDate = Math.floor(Date.now() / 1_000)) {
  const values = new URLSearchParams({ auth_date: String(authDate), query_id: "fixture-query", user: JSON.stringify(user) });
  const check = [...values.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  values.set("hash", createHmac("sha256", secret).update(check).digest("hex"));
  return values.toString();
}

/** Մուտք Mini App-ով (/telegram/session). վերադարձնում է cookie-ն («անուն=արժեք»)՝ հաջորդ կանչերի համար։ */
export async function signIn(mf: Miniflare, site: string, botToken: string, id: number) {
  const session = await mf.dispatchFetch(`${site}/telegram/session`, {
    method: "POST", headers: { "content-type": "application/json", origin: site },
    body: JSON.stringify({ initData: telegramInitData(botToken, { id, first_name: "Fixture" }) }),
  });
  await session.arrayBuffer();
  if (session.status !== 200) throw new Error(`մուտքը չստացվեց՝ ${session.status}`);
  return (session.headers.get("set-cookie") ?? "").split(";", 1)[0]!;
}

/** Արժեքը՝ փոքր ուշացումով. չեղարկվում է `signal`-ով (թեստերում «դանդաղ» հարցում)։ */
export function delayedValue<T>(value: T, signal: AbortSignal, delayMs = 20) {
  return new Promise<T>((resolvePromise, reject) => {
    const timer = setTimeout(() => { cleanup(); resolvePromise(value); }, delayMs);
    const aborted = () => { clearTimeout(timer); cleanup(); reject(signal.reason); };
    const cleanup = () => signal.removeEventListener("abort", aborted);
    signal.addEventListener("abort", aborted, { once: true });
  });
}

// Ինչ է անում այս ֆայլը. կայքի Worker-ի ինտեգրացիոն թեստերի ընդհանուր մասը՝ Miniflare-ի գործարկում, migration-ներ, Telegram-ի initData, մուտք և `delayedValue`։
// Կանչում են tests/worker-*.test.ts, tests/library-*.ts և tests/async-lifecycle.test.ts ֆայլերը։
