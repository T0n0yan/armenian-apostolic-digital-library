// IndexNow. Bing-ին, Yandex-ին և մյուս որոնողներին հայտնում է կայքի նոր կամ թարմացված էջերը,
// որ դրանք արագ ինդեքսավորվեն։ Էջերը վերցնում է կայքի sitemap.xml-ից ըստ <lastmod>-ի։
//   node scripts/indexnow.ts            — վերջին 2 օրվա էջերը
//   node scripts/indexnow.ts --days 7   — վերջին 7 օրվա էջերը
//   node scripts/indexnow.ts --all      — sitemap-ի բոլոր էջերը (միայն առաջին անգամ)
//   node scripts/indexnow.ts --dry-run  — միայն ցույց է տալիս, ոչինչ չի ուղարկում
import { pathToFileURL } from "node:url";

export const INDEXNOW_SITE = "https://apostolic.am";
// Բանալին գաղտնի չէ. այն նաև public/<բանալի>.txt ֆայլում է, որով որոնողը ստուգում է, որ կայքը մերն է։
export const INDEXNOW_KEY = "b2abc6515003d829feade99dabf0c584";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS = 10_000;

/** sitemap.xml-ից վերադարձնում է այն հասցեները, որոնց lastmod-ը since-ից ոչ ավելի հին է (կամ բոլորը)։ */
export function pickSitemapUrls(xml: string, since: string | null): string[] {
  const urls: string[] = [];
  for (const [, entry] of xml.matchAll(/<url>([\s\S]*?)<\/url>/gu)) {
    const loc = /<loc>([^<]+)<\/loc>/u.exec(entry)?.[1]?.trim();
    if (!loc?.startsWith(`${INDEXNOW_SITE}/`)) continue;
    const lastmod = /<lastmod>([^<]+)<\/lastmod>/u.exec(entry)?.[1]?.trim().slice(0, 10);
    if (since === null || (lastmod && lastmod >= since)) urls.push(loc.replaceAll("&amp;", "&"));
  }
  return [...new Set(urls)].slice(0, MAX_URLS);
}

/** Օրերի քանակից ստանում է «YYYY-MM-DD» ամսաթիվը (UTC)։ */
export function sinceDate(days: number, now = new Date()) {
  return new Date(now.getTime() - days * 86_400_000).toISOString().slice(0, 10);
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const daysIndex = args.indexOf("--days");
  const days = daysIndex >= 0 ? Number(args[daysIndex + 1]) : 2;
  if (!Number.isFinite(days) || days < 0) throw new Error("--days պետք է թիվ լինի։");
  const since = args.includes("--all") ? null : sinceDate(days);

  const response = await fetch(`${INDEXNOW_SITE}/sitemap.xml`, { headers: { "user-agent": "apostolic-indexnow/1.0" } });
  if (!response.ok) throw new Error(`sitemap.xml-ը չբացվեց (${response.status})։`);
  const urls = pickSitemapUrls(await response.text(), since);
  console.log(`Էջեր ${since ? `${since}-ից ի վեր` : "բոլորը"}՝ ${urls.length}`);
  if (urls.length === 0 || dryRun) return;

  const result = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(INDEXNOW_SITE).host,
      key: INDEXNOW_KEY,
      keyLocation: `${INDEXNOW_SITE}/${INDEXNOW_KEY}.txt`,
      urlList: urls,
    }),
  });
  // 200 և 202՝ ընդունված է։ Մնացածը՝ սխալ (օր.՝ 403 բանալին չգտնվեց, 422 օտար հասցե, 429 շատ հաճախ)։
  console.log(`IndexNow-ի պատասխանը՝ ${result.status}`);
  if (result.status !== 200 && result.status !== 202) {
    console.log(await result.text());
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

// Ինչ է անում այս ֆայլը. IndexNow-ով որոնողներին (Bing, Yandex, …) ուղարկում է apostolic.am-ի նոր էջերը։
// Կանչում է .github/workflows/indexnow.yml-ը (պռոդի Deploy-ից և Cloud sync-ից հետո)։ Թեստ՝ tests/indexnow.test.ts։
