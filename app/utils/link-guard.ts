// Արտաքին հղումների պահակի մաքուր մասերը (առանց ցանցի և բազայի). թեստերը՝ tests/link-guard.test.ts։

export type LinkStatus = "new" | "ok" | "redirect" | "unreachable" | "parked" | "error";

/** Մեր սեփական և Telegram-ի հասցեները չեն ստուգվում (դրանք չեն կարող «վաճառվել»)։ */
const SKIPPED_SITES = new Set(["apostolic.am", "t.me", "telegram.me", "telegram.org", "telegra.ph"]);

/** Երկրորդ մակարդակի ընդհանուր վերջավորություններ (com.am, org.uk…). կայքի անունը մեկ մաս ավելի է։ */
const SECOND_LEVEL = new Set(["com", "org", "net", "gov", "edu", "co", "ac", "mil", "info"]);

const URL_PATTERN = /\bhttps?:\/\/[^\s<>"'«»\\\]\u0000-\u001f]+/giu;
// Վերջի կետադրությունը, նաև հայերենը (։ ՝ ՞ ՛ ՜)
const TRAILING = /[.,;:!?»'"\]…\u0589\u055d\u055e\u055b\u055c]+$/u;

/** Հոսթը առանց «www.»-ի, փոքրատառ. սխալ հասցեի դեպքում՝ null։ */
export function hostOf(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    const host = parsed.hostname.toLowerCase().replace(/^www\./u, "").replace(/\.$/u, "");
    return host.includes(".") ? host : null;
  } catch { return null; }
}

/** Կայքի «գրանցված» անունը. archive.org, web.archive.org → archive.org, mfa.gov.am → mfa.gov.am։ */
export function siteOf(host: string) {
  const parts = host.split(".");
  if (parts.length <= 2) return host;
  const take = SECOND_LEVEL.has(parts[parts.length - 2]) && parts[parts.length - 1].length === 2 ? 3 : 2;
  return parts.slice(-take).join(".");
}

export function isSkipped(host: string) {
  return SKIPPED_SITES.has(siteOf(host));
}

function clean(url: string) {
  let value = url;
  for (let previous = ""; previous !== value;) {
    previous = value;
    value = value.replace(TRAILING, "");
    // «(…)»-ի մեջ գրված հասցեի վերջի փակագիծը
    if (value.endsWith(")") && !value.includes("(")) value = value.slice(0, -1);
  }
  return value;
}

/** Տեքստի բոլոր http(s) հասցեները։ */
export function urlsInText(text: string) {
  return [...text.matchAll(URL_PATTERN)].map((match) => clean(match[0]));
}

type Entity = { type?: unknown; offset?: unknown; length?: unknown; url?: unknown };

/**
 * JSON-ի (Telegram-ի ձևավորված տեքստ, rich_content) բոլոր հղումները. «url» entity-ն (օր.՝ «armchurch.info» առանց
 * http-ի, որ Telegram-ը ինքն է հղում դարձնում), «text_link»-ի url-ը և ամեն տողի մեջ գրված http(s) հասցեները։
 */
export function urlsInJson(value: unknown, found: string[] = []) {
  if (typeof value === "string") { found.push(...urlsInText(value)); return found; }
  if (Array.isArray(value)) { for (const item of value) urlsInJson(item, found); return found; }
  if (!value || typeof value !== "object") return found;
  const record = value as { text?: unknown; entities?: unknown };
  if (typeof record.text === "string" && Array.isArray(record.entities)) {
    for (const entity of record.entities as Entity[]) {
      if (entity?.type === "url" && typeof entity.offset === "number" && typeof entity.length === "number") {
        const piece = record.text.slice(entity.offset, entity.offset + entity.length).trim();
        if (piece) found.push(/^https?:\/\//iu.test(piece) ? piece : `http://${piece}`);
      }
    }
  }
  for (const item of Object.values(value)) urlsInJson(item, found);
  return found;
}

export function urlsInJsonText(json: string | null | undefined) {
  if (!json) return [];
  try { return urlsInJson(JSON.parse(json)); } catch { return urlsInText(json); }
}

/** Միայն ստուգվող արտաքին հղումները՝ մեկ անգամ, իրենց կայքով։ */
export function externalLinks(urls: string[]) {
  const links = new Map<string, string>();
  for (const url of urls) {
    const host = hostOf(url);
    if (!host || isSkipped(host) || url.length > 2000) continue;
    links.set(url, siteOf(host));
  }
  return [...links].map(([url, domain]) => ({ url, domain }));
}

/** Վաճառվող/«կայանված» դոմենի նշաններ (ամբողջ HTML-ում, նաև script-երում)։ */
const PARKED_SIGNS = [
  /domain\s+(?:name\s+)?(?:is|may\s+be)\s+for\s+sale/iu,
  /buy\s+this\s+domain/iu,
  /this\s+domain\s+(?:has\s+)?(?:expired|is\s+parked)/iu,
  /domain\s+parking|parked\s+(?:free|domain)|parkingcrew|bodis\.com|sedoparking|sedo\.com|dan\.com|afternic|hugedomains|undeveloped\.com|above\.com/iu,
];
/** Անպատշաճ բովանդակության բառեր. միայն էջի տեսանելի տեքստում (ոչ CSS-ում. «font-size-xxx-large»-ը խնդիր չէ)։ */
const ADULT_WORDS = /(?<![\p{L}\p{N}_-])(?:porn\w*|xxx|sex\s*cams?|escorts?|casino|betting|slots?\s+online|viagra)(?![\p{L}\p{N}_-])/iu;

/** Էջի տեսանելի տեքստը. առանց style/script/noscript-ի և թեգերի։ */
export function visibleText(html: string) {
  const title = /<title[^>]*>([^<]*)/iu.exec(html)?.[1] ?? "";
  return `${title} ${html.replace(/<(style|script|noscript|svg)\b[\s\S]*?<\/\1>/giu, " ").replace(/<[^>]+>/gu, " ")}`;
}

export function looksParked(html: string) {
  return PARKED_SIGNS.some((sign) => sign.test(html)) || ADULT_WORDS.test(visibleText(html));
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };

/** Էջի <title>-ը, կարճ, առանց HTML նշանների։ */
export function pageTitle(html: string) {
  const raw = /<title[^>]*>([\s\S]*?)<\/title>/iu.exec(html)?.[1] ?? "";
  return raw
    .replace(/&(#\d+|#x[\da-f]+|[a-z]+\d*);/giu, (whole, code: string) => {
      if (code.startsWith("#x")) return String.fromCodePoint(Number.parseInt(code.slice(2), 16));
      if (/^#\d+$/u.test(code) && code !== "#39") return String.fromCodePoint(Number(code.slice(1)));
      return ENTITIES[code.toLowerCase()] ?? whole;
    })
    .replace(/\s+/gu, " ").trim().slice(0, 160);
}

/** Թույլ է տալիս արդյոք կայքը իրեն ցույց տալ ուրիշ կայքի ներսում (iframe)։ */
export function frameAllowed(headers: Headers) {
  if (headers.get("x-frame-options")?.trim()) return false;
  const ancestors = /frame-ancestors([^;]*)/iu.exec(headers.get("content-security-policy") ?? "")?.[1]?.trim();
  if (!ancestors) return true;
  return ancestors.split(/\s+/u).some((source) => source === "*" || source === "https:" || /^https:\/\/(\*\.)?apostolic\.am$/iu.test(source));
}

/** Էջի ներսի վերահղումը (<meta http-equiv="refresh"> կամ location=…), եթե կա։ */
export function pageRedirect(html: string, base: string) {
  const meta = /<meta[^>]+http-equiv=["']?refresh["']?[^>]*content=["'][^"']*url\s*=\s*['"]?([^"'>\s]+)/iu.exec(html);
  const script = /(?:window|document|top)\.location(?:\.href)?\s*=\s*["']([^"']+)["']/iu.exec(html);
  const target = meta?.[1] ?? script?.[1];
  if (!target) return null;
  try { return new URL(target, base).toString(); } catch { return null; }
}

/** Ինչ է հաստատում տերը. վերահղման կայքը, «#<վիճակ>» խնդրի դեպքում, '' երբ ամեն ինչ լավ է։ */
export function approvalSignature(row: { status: LinkStatus | string; target: string }) {
  if (row.status === "redirect") return row.target;
  return row.status === "ok" || row.status === "new" ? "" : `#${row.status}`;
}

/**
 * Խնդի՞ր է արդյոք. դատարկ տող, երբ ամեն ինչ լավ է, այլապես՝ խնդրի կարճ նկարագիր (նույն խնդրի մասին
 * տիրոջը երկրորդ անգամ չենք գրում)։ Տիրոջ հաստատածը խնդիր չէ, քանի դեռ վիճակը նույնն է։
 */
export function problemKey(row: { approved: number | boolean; approved_target: string; status: LinkStatus | string; target: string }) {
  if (row.status === "new") return "";
  const key = row.status === "redirect" ? `redirect:${row.target}` : row.status === "ok" ? "unapproved" : row.status;
  if (!row.approved) return key;
  if (row.status === "ok" || approvalSignature(row) === row.approved_target) return "";
  return key;
}

export const STATUS_LABELS: Record<string, string> = {
  new: "Դեռ չի ստուգվել",
  ok: "Բացվում է",
  redirect: "Տանում է ուրիշ կայք",
  unreachable: "Չի գտնվում (դոմենը կարող է ժամկետանց լինել)",
  parked: "Վաճառվող կամ անպատշաճ էջ",
  error: "Սխալ է տալիս",
};
