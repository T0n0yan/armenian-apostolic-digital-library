#!/usr/bin/env node
// Պատարագամատույցի սկաները → public/patarag/<անուն>.webp (կայքի համար թեթև)։
// Նկարներ՝ մինչև 900px, նոտաներ՝ մինչև 1400px լայնությամբ, մոխրագույն։ Պետք է ImageMagick (convert)։
// Գործարկում՝ node scripts/build-pataragamatuyc-images.mjs (միայն սկաները փոխելիս)
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(ROOT, "docs/pataragamatuyc/scans");
const OUTPUT = join(ROOT, "public/patarag");
mkdirSync(OUTPUT, { recursive: true });

let total = 0;
for (const file of readdirSync(SOURCE).sort()) {
  if (!/\.(png|jpe?g)$/iu.test(file)) continue;
  if (Number.parseInt(file, 10) > 55) continue; // Հոգեհանգստյան կարգը (էջ 56–61) կայքում չկա
  const music = file.includes("-nota-");
  const target = join(OUTPUT, file.replace(/\.\w+$/u, ".webp"));
  const size = music ? ["-resize", "1400x>", "-colorspace", "Gray"] : ["-resize", "900x900>"];
  // eXIf-ի CRC նախազգուշացումները (որոշ PNG-եր) չեն խանգարում
  execFileSync("convert", [join(SOURCE, file), "-auto-orient", "-strip", ...size, "-quality", music ? "70" : "72", target], { stdio: ["ignore", "ignore", "ignore"] });
  total += statSync(target).size;
}
console.log(`public/patarag՝ ${readdirSync(OUTPUT).length} ֆայլ, ${(total / 1024 / 1024).toFixed(1)} MB`);
