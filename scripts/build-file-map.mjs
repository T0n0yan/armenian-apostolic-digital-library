// Կայքի բոլոր ֆայլերի ցուցակը քարտեզի համար → docs/architecture/files.md (ձեռքով չխմբագրել)։
// Բացատրությունը (մեկ տող հայերեն) գրվում է ձեռքով docs/architecture/file-notes.md-ում,
// իսկ մնացածը հաշվում է այս ֆայլը. հասցեն, ով է օգտագործում, որ աղյուսակներին է դիպչում, երբ է աշխատում, թեստը։
// Աշխատեցնել՝ node scripts/build-file-map.mjs (build-architecture-page.mjs-ը ինքն է կանչում)։
// «--check»՝ միայն ասում է, որ ֆայլերը դեռ բացատրություն չունեն (check.sh-ը կանչում է, չի ձախողում)։
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");
const notesPath = "docs/architecture/file-notes.md";
const target = "docs/architecture/files.md";

// Ֆայլերը. git-ի ֆայլերը, առանց նկարների, տառատեսակների, փաստաթղթերի և public-ի։
const SKIP = /^(docs\/|public\/|\.claude\/|node_modules\/)|\.(png|jpe?g|webp|gif|svg|ico|woff2?|ttf|otf|glb|gltf|bin|mp3|mp4|m4a|pdf|lock)$|(^|\/)(pnpm-lock\.yaml|\.gitkeep|\.DS_Store)$/;
const files = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" })
  .split("\n").filter((file) => file && !SKIP.test(file) && existsSync(new URL(file, root))).sort();
const fileSet = new Set(files);
const isCode = (file) => /\.(ts|tsx|mjs|js)$/.test(file);

// Ձեռքով գրված բացատրությունները. տող «- `ճանապարհ` — տեքստ»։
const notes = new Map();
if (existsSync(new URL(notesPath, root))) {
  for (const line of read(notesPath).split("\n")) {
    const match = /^- `([^`]+)` — (.+)$/.exec(line.trim());
    if (match) notes.set(match[1], match[2].trim());
  }
}

// Migration-ներ. ինչ աղյուսակ է ստեղծում կամ փոխում։
const tables = new Set();
const migrationFacts = new Map();
for (const file of files.filter((name) => name.startsWith("migrations/") && name.endsWith(".sql"))) {
  const sql = read(file);
  const created = [...sql.matchAll(/CREATE (?:VIRTUAL )?TABLE (?:IF NOT EXISTS )?["`]?(\w+)/gi)].map((m) => m[1]);
  const altered = [...sql.matchAll(/ALTER TABLE ["`]?(\w+)/gi)].map((m) => m[1]);
  const indexed = [...sql.matchAll(/CREATE (?:UNIQUE )?INDEX (?:IF NOT EXISTS )?\w+ ON ["`]?(\w+)/gi)].map((m) => m[1]);
  const filled = [...sql.matchAll(/(?:INSERT (?:OR \w+ )?INTO|UPDATE|DELETE FROM) ["`]?(\w+)/gi)].map((m) => m[1]);
  for (const name of created) tables.add(name);
  migrationFacts.set(file, { created, altered, indexed, filled });
}
for (const facts of migrationFacts.values()) {
  for (const key of ["altered", "indexed", "filled"]) facts[key] = [...new Set(facts[key])].filter((name) => tables.has(name) && !facts.created.includes(name));
}

// Էջերի հասցեները (app/routes.ts)։
const urls = new Map();
if (fileSet.has("app/routes.ts")) {
  for (const match of read("app/routes.ts").matchAll(/(index|route)\(\s*(?:"([^"]*)",\s*)?"(routes\/[^"]+)"/g)) {
    const file = `app/${match[3]}`;
    const url = match[1] === "index" ? "/" : `/${match[2]}`;
    urls.set(file, [...(urls.get(file) ?? []), url]);
  }
}

// Ով ում է օգտագործում (import-ներ)։
const resolveImport = (from, spec) => {
  let base;
  if (spec.startsWith("~/")) base = `app/${spec.slice(2)}`;
  else if (spec.startsWith(".")) base = new URL(spec, new URL(from, "file:///r/")).pathname.slice(3);
  else return null;
  const tries = [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, `${base}.js`, `${base}/index.ts`, `${base}/index.tsx`];
  if (/\.js$/.test(base)) tries.push(base.replace(/\.js$/, ".ts"), base.replace(/\.js$/, ".tsx"));
  return tries.find((path) => fileSet.has(path)) ?? null;
};
const usedBy = new Map();
const testsOf = new Map();
const sqlTables = new Map();
for (const file of files.filter(isCode)) {
  const text = read(file);
  for (const match of text.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g)) {
    const resolved = resolveImport(file, match[1]);
    if (!resolved || resolved === file) continue;
    const map = file.startsWith("tests/") ? testsOf : usedBy;
    map.set(resolved, new Set([...(map.get(resolved) ?? []), file]));
  }
  if (!file.startsWith("tests/")) {
    const found = new Set();
    for (const match of text.matchAll(/\b(?:FROM|JOIN|INTO|UPDATE|TABLE)\s+["`]?(\w+)/g)) if (tables.has(match[1])) found.add(match[1]);
    if (found.size) sqlTables.set(file, [...found].sort());
  }
}

// GitHub-ի աշխատանքները. երբ են աշխատում։
const workflowWhen = (file) => {
  const yml = read(file);
  const when = [];
  for (const match of yml.matchAll(/cron:\s*["']([^"']+)["']/g)) when.push(`ժամանակացույցով \`${match[1]}\` (UTC)`);
  if (/^\s*push:/m.test(yml)) when.push("push-ից հետո");
  if (/^\s*pull_request:/m.test(yml)) when.push("PR-ի ժամանակ");
  if (/workflow_dispatch:/.test(yml)) when.push("ձեռքով կամ Worker-ի կանչով (workflow_dispatch)");
  return when.join(", ");
};
const crons = /"crons":\s*\[([^\]]*)\]/.exec(fileSet.has("wrangler.jsonc") ? read("wrangler.jsonc") : "")?.[1]?.replace(/"/g, "`").replace(/,\s*/g, ", ");

const short = (path) => path.replace(/^app\//, "").replace(/^services\/telegram-bridge\/src\//, "bridge/");
const list = (items, max = 4) => {
  const sorted = [...items].sort();
  const shown = sorted.slice(0, max).map((path) => `\`${short(path)}\``).join(", ");
  return sorted.length > max ? `${shown} և ևս ${sorted.length - max}` : shown;
};

const describe = (file) => {
  const facts = [];
  const note = notes.get(file);
  if (urls.has(file)) facts.push(`Հասցե՝ ${urls.get(file).map((url) => `\`${url}\``).join(", ")}`);
  if (file.startsWith(".github/workflows/")) facts.push(`Երբ՝ ${workflowWhen(file) || "—"}`);
  if (file === "workers/app.ts" && crons) facts.push(`Cron-ներ՝ ${crons} (UTC)`);
  const migration = migrationFacts.get(file);
  if (migration) {
    if (migration.created.length) facts.push(`Ստեղծում է՝ ${migration.created.map((name) => `\`${name}\``).join(", ")}`);
    if (migration.altered.length) facts.push(`Փոխում է՝ ${migration.altered.map((name) => `\`${name}\``).join(", ")}`);
    if (migration.indexed.length) facts.push(`Ինդեքս՝ ${migration.indexed.map((name) => `\`${name}\``).join(", ")}`);
    if (migration.filled.length) facts.push(`Լցնում/ուղղում է՝ ${migration.filled.map((name) => `\`${name}\``).join(", ")}`);
  }
  if (usedBy.has(file)) facts.push(`Օգտագործում են (${usedBy.get(file).size})՝ ${list(usedBy.get(file))}`);
  if (sqlTables.has(file)) facts.push(`Աղյուսակներ՝ ${sqlTables.get(file).map((name) => `\`${name}\``).join(", ")}`);
  if (testsOf.has(file)) facts.push(`Թեստ՝ ${list(testsOf.get(file), 3)}`);
  if (file.startsWith("tests/") && !note) {
    const subjects = [...usedBy.keys()].filter((key) => testsOf.get(key)?.has(file));
    const auto = subjects.length ? `Ստուգում է ${list(subjects, 3)}-ը` : "Ավտոմատ ստուգում";
    return `${auto}։${facts.length ? ` ${facts.join(". ")}։` : ""}`;
  }
  if (migration && !note) {
    const name = file.replace(/^migrations\/\d+_/, "").replace(/\.sql$/, "").replace(/_/g, " ");
    return `Բազայի փոփոխություն («${name}»), աշխատում է մեկ անգամ թողարկման ժամանակ։${facts.length ? ` ${facts.join(". ")}։` : ""}`;
  }
  const text = (note ?? "⚠ Բացատրություն դեռ չկա").replace(/[։.]$/, "");
  return `${text}։${facts.length ? ` ${facts.join(". ")}։` : ""}`;
};

// Խմբերը՝ քարտեզի ենթավերնագրեր։
const GROUPS = [
  ["Արմատ. կարգավորումներ", (file) => !file.includes("/")],
  ["Էջեր և API-ներ (app/routes)", (file) => file.startsWith("app/routes/") || file === "app/routes.ts"],
  ["Տվյալներ և սերվերի տրամաբանություն (app/data)", (file) => file.startsWith("app/data/")],
  ["Էկրանի մասեր (app/components)", (file) => file.startsWith("app/components/")],
  ["Օգնական ֆունկցիաներ (app/utils)", (file) => file.startsWith("app/utils/")],
  ["Մուտք և իրավունքներ (app/auth)", (file) => file.startsWith("app/auth/")],
  ["React hook-եր (app/hooks)", (file) => file.startsWith("app/hooks/")],
  ["3D (app/church3d, app/vessels3d)", (file) => /^app\/(church3d|vessels3d)\//.test(file)],
  ["Կայքի կմախք և ոճեր (app/*)", (file) => file.startsWith("app/")],
  ["Cloudflare Worker (workers)", (file) => file.startsWith("workers/")],
  ["Ընդհանուր կոդ (shared)", (file) => file.startsWith("shared/")],
  ["Telegram-ի կամուրջ (services/telegram-bridge)", (file) => file.startsWith("services/")],
  ["Սկրիպտներ (scripts)", (file) => file.startsWith("scripts/")],
  ["GitHub Actions (.github)", (file) => file.startsWith(".github/")],
  ["Բազայի migration-ներ (migrations)", (file) => file.startsWith("migrations/")],
  ["Թեստեր (tests)", (file) => file.startsWith("tests/")],
  ["Այլ", () => true],
];
const grouped = new Map(GROUPS.map(([title]) => [title, []]));
for (const file of files) grouped.get(GROUPS.find(([, test]) => test(file))[0]).push(file);

const missing = files.filter((file) => !notes.has(file) && !file.startsWith("tests/") && !file.startsWith("migrations/"));

if (process.argv.includes("--check")) {
  if (missing.length) {
    const shown = missing.slice(0, 8).join(", ");
    console.log(`Քարտեզ. ${missing.length} ֆայլ բացատրություն չունի (${notesPath})՝ ${shown}${missing.length > 8 ? " …" : ""}`);
  }
  process.exit(0);
}

const out = [
  "## Ֆայլերի ցուցակ",
  "",
  `Կայքի բոլոր ${files.length} ֆայլը՝ խմբերով։ Ամեն տողում՝ ինչ է անում, իսկ մնացածը մեքենան ինքն է հաշվում. **Հասցե** (որ էջում է բացվում), **Օգտագործում են** (որ ֆայլերն են այն կանչում), **Աղյուսակներ** (բազայի որ աղյուսակներին է դիպչում), **Երբ** (ժամանակացույց), **Թեստ** (որ ստուգումն է այն ստուգում)։ Որոնման դաշտում գրեք ֆայլի անունը կամ աղյուսակը, և կգտնեք։`,
  "",
  `> Նոր ֆայլը այստեղ ինքն է հայտնվում «⚠ Բացատրություն դեռ չկա» նշումով, մինչև մեկը գրի նրա տողը ${notesPath}-ում։ Հիմա բացատրություն չունի՝ ${missing.length}։ Այս ցուցակը ստեղծում է \`scripts/build-file-map.mjs\`-ը. ձեռքով չխմբագրել։`,
  "",
];
for (const [title, group] of grouped) {
  if (!group.length) continue;
  out.push(`### ${title} · ${group.length}`, "");
  for (const file of group) out.push(`- **\`${file}\`** — ${describe(file)}`);
  out.push("");
}
writeFileSync(new URL(target, root), `${out.join("\n")}`);
console.log(`${target}՝ ${files.length} ֆայլ, առանց բացատրության՝ ${missing.length}`);
