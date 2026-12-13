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

// Ինչ է անում այս ֆայլը. կայքի Worker-ի ինտեգրացիոն թեստերի ընդհանուր մասը՝ Miniflare-ի գործարկում և migration-ներ։
// Կանչում են tests/telegram-bridge.test.ts և tests/worker-*.test.ts ֆայլերը։
