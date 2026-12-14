/** Wrangler-ի կանչը (D1 SQL, R2 վերբեռնում)՝ ցանցի խափանումների կրկնությամբ, և SQL արժեքների անվտանգ գրառումը։ */

import { once } from "node:events";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

// The same code serves staging and production; CLOUD_SYNC_ENV picks the D1 database and R2 bucket.
const CLOUD_ENV = process.env.CLOUD_SYNC_ENV === "production" ? "production" : "staging";
const DATABASE = `armenian-apostolic-digital-library-${CLOUD_ENV}`;
export const BUCKET = `armenian-apostolic-library-media-${CLOUD_ENV}`;

export function sql(value: string | number | null | undefined) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Unsafe numeric SQL value.");
    return String(value);
  }
  return `'${value.replaceAll("'", "''")}'`;
}

export function json(value: unknown) { return sql(JSON.stringify(value)); }

const transientWranglerError = /Unable to resolve|ENOTFOUND|EAI_AGAIN|ECONNRESET|ECONNREFUSED|ETIMEDOUT|fetch failed|socket hang up|timed? ?out|Service Unavailable|Bad Gateway|Internal server error|\(50[234]\)|status 5\d\d/iu;

/**
 * Runs Wrangler, retrying network blips (up to 4 attempts with backoff). Streaming uploads are not
 * retried here because their body is already consumed; a failed upload is recorded and the next
 * sync retries it.
 */
export async function wrangler(args: string[], stdin?: AsyncIterable<Uint8Array>) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await wranglerOnce(args, stdin);
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (stdin || attempt >= 4 || !transientWranglerError.test(message)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 2_000 * 2 ** (attempt - 1)));
    }
  }
}

async function wranglerOnce(args: string[], stdin?: AsyncIterable<Uint8Array>) {
  const child = spawn(process.execPath, [join(process.cwd(), "node_modules/wrangler/bin/wrangler.js"), ...args], {
    cwd: process.cwd(), stdio: [stdin ? "pipe" : "ignore", "pipe", "pipe"], env: process.env,
  });
  let stdout = "";
  let stderr = "";
  const output = child.stdout!;
  const errors = child.stderr!;
  const input = child.stdin;
  output.setEncoding("utf8");
  errors.setEncoding("utf8");
  output.on("data", (chunk: string) => { if (stdout.length < 2_000_000) stdout += chunk; });
  errors.on("data", (chunk: string) => { if (stderr.length < 32_000) stderr += chunk; });
  if (stdin) {
    if (!input) throw new Error("Wrangler stdin is unavailable.");
    // Առանց լսիչի stdin-ի սխալը (օր.՝ wrangler-ը փակվեց) ամբողջ պրոցեսն է գցում։
    input.on("error", () => {});
    try {
      for await (const chunk of stdin) {
        if (!input.write(chunk)) await once(input, "drain");
      }
      input.end();
    } catch (error) {
      input.destroy();
      child.kill("SIGTERM");
      throw error;
    }
  }
  const [code] = await once(child, "exit") as [number | null];
  if (code !== 0) {
    // Wrangler prints some errors (auth, permissions) to stdout, so include both streams.
    const details = `${stderr} ${stdout.slice(-2_000)}`.replace(/\u001b\[[0-9;]*m/gu, "").replace(/\s+/gu, " ").trim();
    throw new Error(`Wrangler operation failed (${code}): ${details.slice(0, 800)}`);
  }
  return stdout;
}

export async function executeSql(contents: string) {
  const directory = await mkdtemp(join(tmpdir(), "telegram-cloud-sync-"));
  const file = join(directory, "operation.sql");
  try {
    await writeFile(file, contents, { mode: 0o600, flag: "wx" });
    return await wrangler(["d1", "execute", DATABASE, "--remote", "--env", CLOUD_ENV, "--file", file, "--yes"]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function query<T>(command: string): Promise<T[]> {
  const output = await wrangler([
    "d1", "execute", DATABASE, "--remote", "--env", CLOUD_ENV, "--command", command, "--json",
  ]);
  const parsed = JSON.parse(output) as Array<{ results?: T[] }>;
  return parsed.flatMap((item) => item.results ?? []);
}
// Ինչ է անում այս ֆայլը. աշխատեցնում է wrangler-ը (D1-ի SQL, R2-ի put)՝ staging/production ըստ CLOUD_SYNC_ENV-ի, կրկնում է
// ցանցի սխալները և կարդում JSON արդյունքը։ Կանչում են այս պանակի մյուս ֆայլերը և `diagnose-topic.ts`-ը (`query`)։
