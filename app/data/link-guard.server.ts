// Արտաքին հղումների պահակ. ամեն կիրակի (workers/clock.ts, «links» ժամացույցը) հավաքում է կայքի բոլոր
// արտաքին հղումները, ամեն կայքը ստուգում է մեկ անգամ (վերահղումներին առանց հետևելու) և տիրոջը գրում,
// եթե նոր խնդիր կա։ Բովանդակությունը ինքը չի փոխում. որոշում է տերը (/admin/links)։
import { createMaterialId } from "../../shared/telegram-bridge-contract";
import { externalLinks, frameAllowed, hostOf, looksParked, pageRedirect, pageTitle, problemKey, siteOf, STATUS_LABELS, urlsInJsonText, urlsInText, type LinkStatus } from "../utils/link-guard";
import { materialPath } from "../utils/material-path";

export type LinkOccurrence = { url: string; domain: string; source: string; title: string; path: string };
export type CheckResult = { status: LinkStatus; target: string; detail: string; title?: string; frameOk?: boolean };
export type LinkDomainRow = {
  domain: string; approved: number; approved_target: string; approved_at: string | null; status: LinkStatus;
  target: string; detail: string; link_count: number; checked_at: string | null; notified_key: string;
  page_title: string; frame_ok: number | null;
};

/** Մեկ ալարմում ստուգվող կայքերի թիվը (ամեն կայք՝ մինչև 6 հարցում, Worker-ի 50-ի սահմանից ցածր)։ */
export const SITES_PER_RUN = 6;
const FETCH_TIMEOUT_MS = 10_000;
const BODY_LIMIT = 200_000;
const MAX_HOPS = 5;

type MaterialRow = {
  chat_id: string; message_id: number; title: string; content_text: string; caption_text: string;
  formatted_text_json: string; formatted_caption_json: string; rich_content_json: string | null;
};
type PlaceRow = { id: string; name: string; body: string };

/** Կայքի բոլոր հրապարակային արտաքին հղումները և որտեղ են նրանք։ */
export async function collectLinks(db: D1Database): Promise<LinkOccurrence[]> {
  const [materials, places] = await Promise.all([
    db.prepare(`SELECT chat_id, message_id, title, content_text, caption_text, formatted_text_json, formatted_caption_json, rich_content_json
      FROM library_materials WHERE sync_state = 'ready' AND deleted_at IS NULL
        AND (instr(formatted_text_json || formatted_caption_json || COALESCE(rich_content_json, ''), '"url"') > 0
          OR instr(lower(content_text || caption_text || COALESCE(rich_content_json, '')), 'http') > 0)`).all<MaterialRow>(),
    db.prepare(`SELECT id, name, description || ' ' || clergy || ' ' || services || ' ' || video_url || ' ' || liturgy || ' ' || open_hours || ' ' || accessibility AS body
      FROM places WHERE published = 1 AND instr(lower(description || clergy || services || video_url || liturgy || open_hours || accessibility), 'http') > 0`).all<PlaceRow>(),
  ]);
  const found = new Map<string, LinkOccurrence>();
  const add = (urls: string[], source: string, title: string, path: string) => {
    for (const { url, domain } of externalLinks(urls)) found.set(`${url}\n${source}`, { url, domain, source, title: title.slice(0, 200), path });
  };
  for (const row of materials.results) {
    const urls = [
      ...urlsInText(row.content_text), ...urlsInText(row.caption_text),
      ...urlsInJsonText(row.formatted_text_json), ...urlsInJsonText(row.formatted_caption_json), ...urlsInJsonText(row.rich_content_json),
    ];
    add(urls, `material:${row.chat_id}:${row.message_id}`, row.title, materialPath(createMaterialId(row.chat_id, row.message_id)));
  }
  for (const row of places.results) add(urlsInText(row.body), `place:${row.id}`, row.name, `/admin/places/${encodeURIComponent(row.id)}`);
  return [...found.values()];
}

/**
 * Հղումների ցուցակը նորից է գրվում, իսկ կայքերի աղյուսակում ավելանում են նորերը և թարմանում հղումների թիվը։
 * Ամեն ինչ մի քանի հարցումով (json_each), որ անվճար պլանի մեկ կանչի սահմանը չանցնի։
 */
export async function saveLinks(db: D1Database, links: LinkOccurrence[]) {
  const counts = new Map<string, number>();
  for (const link of links) counts.set(link.domain, (counts.get(link.domain) ?? 0) + 1);
  await db.batch([
    db.prepare("DELETE FROM link_occurrences"),
    db.prepare(`INSERT OR IGNORE INTO link_occurrences (url, domain, source, title, path)
      SELECT json_extract(value, '$.url'), json_extract(value, '$.domain'), json_extract(value, '$.source'), json_extract(value, '$.title'), json_extract(value, '$.path')
      FROM json_each(?)`).bind(JSON.stringify(links)),
    db.prepare("UPDATE link_domains SET link_count = 0"),
    db.prepare(`INSERT INTO link_domains (domain, link_count)
      SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?) WHERE true
      ON CONFLICT(domain) DO UPDATE SET link_count = excluded.link_count`).bind(JSON.stringify([...counts])),
  ]);
  return [...counts.keys()].sort();
}

async function readSome(response: Response) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < BODY_LIMIT) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel().catch(() => undefined);
  const bytes = new Uint8Array(Math.min(size, BODY_LIMIT));
  let offset = 0;
  for (const chunk of chunks) { const part = chunk.subarray(0, bytes.length - offset); bytes.set(part, offset); offset += part.length; }
  return new TextDecoder().decode(bytes);
}

type Fetcher = (url: string) => Promise<Response>;
const defaultFetch: Fetcher = (url) => fetch(url, {
  redirect: "manual",
  headers: { "user-agent": "Mozilla/5.0 (compatible; ApostolicLinkCheck/1.0; +https://apostolic.am)", accept: "text/html,*/*" },
  signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
});

/** Մեկ կայքի ստուգումը. վերահղումներին հետևում ենք միայն նույն կայքի ներսում։ */
export async function checkSite(domain: string, get: Fetcher = defaultFetch): Promise<CheckResult> {
  let url = `https://${domain}/`;
  let triedHttp = false;
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    let response: Response;
    try { response = await get(url); } catch (error) {
      // https չունեցող հին կայքեր
      if (!triedHttp && hop === 0) { triedHttp = true; url = `http://${domain}/`; hop--; continue; }
      return { status: "unreachable", target: "", detail: String(error instanceof Error ? error.message : error).slice(0, 200) };
    }
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel().catch(() => undefined);
      const next = (() => { try { return new URL(location, url).toString(); } catch { return null; } })();
      const host = next ? hostOf(next) : null;
      if (!next || !host) return { status: "error", target: "", detail: `Սխալ վերահղում. ${location.slice(0, 200)}` };
      if (siteOf(host) !== domain) return { status: "redirect", target: siteOf(host), detail: next.slice(0, 300) };
      url = next;
      continue;
    }
    // Cloudflare-ի 530՝ դոմենը չի գտնվում
    if (response.status === 530) { await response.body?.cancel().catch(() => undefined); return { status: "unreachable", target: "", detail: "HTTP 530" }; }
    const body = await readSome(response).catch(() => "");
    const inner = pageRedirect(body, url);
    const innerHost = inner ? hostOf(inner) : null;
    if (inner && innerHost && siteOf(innerHost) !== domain) return { status: "redirect", target: siteOf(innerHost), detail: inner.slice(0, 300) };
    const page = { detail: `HTTP ${response.status}`, title: pageTitle(body), frameOk: frameAllowed(response.headers) };
    if (looksParked(body)) return { status: "parked", target: "", ...page };
    if (response.status >= 500) return { status: "error", target: "", ...page };
    return { status: "ok", target: "", ...page };
  }
  return { status: "error", target: "", detail: "Չափազանց շատ վերահղումներ" };
}

export function saveCheck(db: D1Database, domain: string, result: CheckResult) {
  return db.prepare("UPDATE link_domains SET status = ?, target = ?, detail = ?, page_title = ?, frame_ok = ?, checked_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE domain = ?")
    .bind(result.status, result.target, result.detail, result.title ?? "", result.frameOk === undefined ? null : Number(result.frameOk), domain).run();
}

/** Նոր խնդիրների մասին մեկ նամակ տիրոջը (Telegram, թիմի խումբ). նույն խնդիրը երկրորդ անգամ չի գրվում։ */
export async function notifyNewProblems(db: D1Database, site: string, send: (text: string) => Promise<boolean>) {
  const { results } = await db.prepare("SELECT * FROM link_domains WHERE link_count > 0 ORDER BY domain").all<LinkDomainRow>();
  const fresh = results.filter((row) => { const key = problemKey(row); return key && key !== row.notified_key; });
  if (fresh.length) {
    // Վերևում՝ իսկական խնդիրները, իսկ մաքուր նոր կայքերը՝ մեկ տողով
    const problems = fresh.filter((row) => problemKey(row) !== "unapproved");
    const clean = fresh.filter((row) => problemKey(row) === "unapproved");
    const lines = problems.slice(0, 30).map((row) => `⚠️ ${row.domain} — ${STATUS_LABELS[row.status] ?? row.status}${row.target ? ` → ${row.target}` : ""} (${row.link_count} հղում)`);
    if (problems.length > 30) lines.push(`… և ևս ${problems.length - 30}`);
    if (clean.length) lines.push(`✅ ${clean.length} նոր կայք, բոլորը մաքուր են (ուրիշ տեղ չեն տանում, վաճառքի/պոռնո/կազինո նշաններ չկան)՝ ${clean.slice(0, 10).map((row) => row.domain).join(", ")}${clean.length > 10 ? "…" : ""}`);
    const head = problems.length ? "Արտաքին հղումներ. կա ուշադրության կարոտ կայք" : "Արտաքին հղումներ. խնդիր չկա";
    const text = `${head} (${site.replace(/^https?:\/\//u, "")})\n\n${lines.join("\n")}\n\nՈչինչ ինքնուրույն չի փոխվել. նայել և հաստատել՝ ${site}/admin/links`;
    if (!await send(text)) return { sent: false, count: fresh.length };
  }
  // Հիշում ենք ներկա վիճակը (լուծված խնդիրը մաքրվում է, որ կրկնվելու դեպքում նորից գրվի)
  const keys = results.map((row) => [row.domain, problemKey(row)]);
  await db.prepare(`UPDATE link_domains SET notified_key = COALESCE((SELECT json_extract(value, '$[1]') FROM json_each(?1) WHERE json_extract(value, '$[0]') = link_domains.domain), notified_key)`)
    .bind(JSON.stringify(keys)).run();
  return { sent: fresh.length > 0, count: fresh.length };
}

export async function listLinkReport(db: D1Database) {
  const [domains, links] = await Promise.all([
    db.prepare("SELECT * FROM link_domains WHERE link_count > 0 ORDER BY domain").all<LinkDomainRow>(),
    db.prepare("SELECT url, domain, source, title, path FROM link_occurrences ORDER BY domain, title LIMIT 2000").all<LinkOccurrence>(),
  ]);
  const byDomain = new Map<string, LinkOccurrence[]>();
  for (const link of links.results) byDomain.set(link.domain, [...byDomain.get(link.domain) ?? [], link]);
  return domains.results
    .map((row) => ({ ...row, problem: problemKey(row), links: byDomain.get(row.domain) ?? [] }))
    .sort((a, b) => Number(!a.problem) - Number(!b.problem) || a.domain.localeCompare(b.domain));
}

/** Բոլոր մաքուր (բացվող, ուրիշ տեղ չտանող) չհաստատված կայքերը՝ մեկ սեղմումով։ */
export function approveCleanDomains(db: D1Database) {
  return db.prepare("UPDATE link_domains SET approved = 1, approved_target = '', approved_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE approved = 0 AND status = 'ok' AND link_count > 0").run();
}

/** Տերը հաստատում է կայքը ներկա վիճակով (վերահղման դեպքում՝ նաև այդ նպատակակետը)։ */
export function approveDomain(db: D1Database, domain: string, approved: boolean) {
  return approved
    ? db.prepare("UPDATE link_domains SET approved = 1, approved_target = CASE status WHEN 'redirect' THEN target WHEN 'ok' THEN '' WHEN 'new' THEN '' ELSE '#' || status END, approved_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE domain = ?").bind(domain).run()
    : db.prepare("UPDATE link_domains SET approved = 0, approved_target = '', approved_at = NULL WHERE domain = ?").bind(domain).run();
}
