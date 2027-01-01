import { resolveContentCategoryId } from "../../shared/telegram-bridge-contract";
/**
 * Searching titles on the phone. The site sends the title index once per content version
 * (/api/search-index: every material's title, section, number and picture, a few dozen KB); the
 * phone keeps it in its storage and searches it with no request at all. The texts themselves stay
 * on the server (the whole library's text would be megabytes): «Փնտրել նաև տեքստերում» asks the
 * server once, and so does a search no title answers.
 */
import {
  matchStoredSearchFields,
  normalizeTelegramSearchText,
  parseTelegramSearchQuery,
  searchAliases,
  type ParsedTelegramSearchQuery,
  type StoredSearchField,
} from "../../shared/telegram-search";
import { foreignSuggestions, translateQuery } from "../../shared/search-foreign";
import type { BridgeContentType } from "../../shared/telegram-bridge-contract";
import type { SearchMaterial } from "../data/search-materials";
import { searchSuggestions } from "./search-suggestions";
import { contentVersionNow, rootSearchState } from "./search-state";

export { rootSearchState };

/** [id, path, title, section id, number, date, content type, picture, media count] */
export type SearchIndexItem = [string, string, string, string, number | null, string | null, string, string | null, number];
export type SearchIndex = { version: string; categories: Record<string, [string, string]>; items: SearchIndexItem[] };

type Prepared = { item: SearchIndexItem; fields: StoredSearchField[]; messageId: number };
export type Loaded = { version: string; index: SearchIndex; prepared: Prepared[] };

const CACHE_NAME = "search-index";
let loaded: Loaded | null = null;
let loading: { version: string; promise: Promise<Loaded | null> } | null = null;

function indexUrl(version: string) {
  return `/api/search-index?v=${encodeURIComponent(version)}`;
}

/** Տարբերակով հասցեի JSON-ը՝ հեռախոսի պահոցից կամ մեկ անգամ ցանցից. նույն ֆայլի հին տարբերակները ջնջվում են։ */
export async function fetchKept<T>(url: string): Promise<T | null> {
  // Kept in the phone's storage, so it survives closing the app; older versions are removed.
  const storage = typeof caches === "undefined" ? null : await caches.open(CACHE_NAME).catch(() => null);
  const kept = await storage?.match(url).catch(() => undefined);
  const response = kept ?? await fetch(url).catch(() => null);
  if (!response?.ok) return null;
  if (!kept && storage && !response.redirected && !response.headers.get("Cache-Control")?.includes("no-store")) {
    await storage.put(url, response.clone()).catch(() => undefined);
    for (const request of await storage.keys().catch(() => [] as Request[])) {
      if (new URL(request.url).pathname === url.split("?")[0] && !request.url.endsWith(url)) await storage.delete(request).catch(() => false);
    }
  }
  return await response.json().catch(() => null) as T | null;
}

function prepare(index: SearchIndex): Prepared[] {
  const sectionNames = new Map(Object.entries(index.categories).map(([id, [name]]) => [id, normalizeTelegramSearchText(name)]));
  return index.items.map((item) => ({
    item,
    messageId: Number(/_(\d+)$/u.exec(item[0])?.[1] ?? 0),
    fields: [
      { kind: "title", normalized: normalizeTelegramSearchText(item[2]), aliases: "", primary: true, blockId: null },
      { kind: "topic", normalized: sectionNames.get(item[3]) ?? "", aliases: "", primary: false, blockId: null },
    ],
  }));
}

/** The title index for the current version, from the phone's storage or, once, from the site. */
export function loadSearchIndex(version = contentVersionNow()): Promise<Loaded | null> {
  if (!version) return Promise.resolve(null);
  if (loaded?.version === version) return Promise.resolve(loaded);
  if (loading?.version === version) return loading.promise;
  const promise = fetchKept<SearchIndex>(indexUrl(version)).then((index) => {
    if (!index?.items) return null;
    loaded = { version, index, prepared: prepare(index) };
    return loaded;
  }).catch(() => null).finally(() => { if (loading?.promise === promise) loading = null; });
  loading = { version, promise };
  return promise;
}

export { foreignSuggestions, translateQuery };

/** Suggestion words: the sections, the common terms and every material title. */
export function indexSuggestionTerms(index: SearchIndex) {
  const dateTitle = /^\d{1,2}\s+\p{L}+,?\s+\d{4}$/u;
  const titles = index.items.map((item) => item[2].replace(/[​-‍﻿]/gu, "").replace(/\s+/gu, " ").trim())
    .filter((title) => title.length >= 3 && title.length <= 80 && !dateTitle.test(title));
  return [...new Set([...searchSuggestions(Object.values(index.categories).map(([name]) => name)), ...titles])];
}

// Latin letters that stand for more than one Armenian letter ("t" is տ or թ, "p" պ or փ…).
const AMBIGUOUS: Array<[string, string]> = [["տ", "թ"], ["պ", "փ"], ["կ", "ք"], ["ր", "ռ"], ["ե", "է"], ["ո", "օ"], ["չ", "ճ"], ["ց", "ծ"]];

function withLatinReadings(parsed: ParsedTelegramSearchQuery): ParsedTelegramSearchQuery {
  if (!/\p{Script=Latin}/u.test(parsed.normalized)) return parsed;
  const readings = new Set(searchAliases(parsed.normalized));
  for (const reading of [...readings]) {
    if (!/\p{Script=Armenian}/u.test(reading)) continue;
    for (const [from, to] of AMBIGUOUS) if (reading.includes(from)) readings.add(reading.replaceAll(from, to));
  }
  return { ...parsed, aliases: [...readings].slice(0, 16) };
}

export function toMaterial(index: SearchIndex, item: SearchIndexItem, scoreCategory: SearchMaterial["scoreCategory"]): SearchMaterial {
  const [id, , title, categoryId, number, date, contentType, thumbnail, mediaCount] = item;
  const [categoryName, categorySlug] = index.categories[categoryId] ?? ["", ""];
  return {
    id, title, telegramUrl: "", categoryName, categorySlug, numberValue: number, dateValue: null, publishedAt: date,
    mediaTypes: [], excerpt: null, contentType: contentType as BridgeContentType, scoreCategory,
    matchReasons: ["telegram", "title"],
    preview: {
      thumbnailUrl: thumbnail, imageUrl: contentType === "photo" ? thumbnail : null, width: null, height: null, mediaCount,
      duration: null, mediaTitle: null, performer: null, pollQuestion: null, pollOptionCount: null,
      locationTitle: null, locationSummary: null, unsupportedType: null, daily: null, clergy: null,
    },
  };
}

const MAX_RESULTS = 100;

/** Titles that answer the query, best first (psalms of one rank in their own order). */
export function searchTitles(index: Loaded, query: string, categoryId = ""): SearchMaterial[] {
  const parsed = withLatinReadings(parseTelegramSearchQuery(translateQuery(query)));
  const candidates = index.prepared.filter((entry) => !categoryId || entry.item[3] === categoryId);
  const number = parsed.messageIdIntent?.messageId;
  if (number) {
    // A bare number: a psalm's number, or a post's own Telegram number.
    const psalms = resolveContentCategoryId(categoryId, index.index.categories[categoryId]?.[0]) === "category_psalms";
    return candidates.filter((entry) => entry.item[4] === number || (!psalms && entry.messageId === number))
      .slice(0, MAX_RESULTS).map((entry) => toMaterial(index.index, entry.item, "message-id"));
  }
  // Բաժնի անունով («Սաղ», «saxmos», «psalm»)՝ այդ բաժնի նյութերը, վերնագրով գտածներից հետո։
  const bySection = Array.from(parsed.normalized).length >= 3;
  return candidates.flatMap((entry) => {
    const title = matchStoredSearchFields(entry.fields.slice(0, 1), parsed);
    if (title) return [{ entry, match: title, section: 0 }];
    const section = bySection ? matchStoredSearchFields(entry.fields.slice(1), parsed) : null;
    return section && section.rank >= 2 ? [{ entry, match: section, section: 1 }] : [];
  }).sort((left, right) =>
    left.section - right.section ||
    right.match.rank - left.match.rank ||
    (left.entry.item[3] === right.entry.item[3] && left.entry.item[4] !== null && right.entry.item[4] !== null ? left.entry.item[4] - right.entry.item[4] : 0) ||
    (right.entry.item[5] ?? "").localeCompare(left.entry.item[5] ?? ""),
  ).slice(0, MAX_RESULTS).map(({ entry, match }) => toMaterial(index.index, entry.item, match.scoreCategory));
}

// Ինչ է անում այս ֆայլը. վերնագրերի ցուցակի բեռնումը և որոնումը հեռախոսում. կանչում են library-search.ts-ը և search-suggestions.tsx-ը։
