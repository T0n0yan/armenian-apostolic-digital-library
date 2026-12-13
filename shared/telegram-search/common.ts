import type {
  BridgeSearchMatch,
  BridgeSearchMatchReason,
  BridgeSearchScoreCategory,
} from "../telegram-bridge-contract";

export type ParsedTelegramSearchQuery = {
  original: string;
  normalized: string;
  tokens: string[];
  aliases: string[];
  messageIdIntent: { kind: "message-id"; messageId: number; explicit: boolean } | null;
};

export type SearchableTelegramFieldKind =
  | "title" | "body" | "caption" | "poll-question" | "poll-option"
  | "location" | "audio" | "document" | "topic" | "hashtag";

export type SearchableTelegramDocument = {
  chatId: string;
  messageId: number;
  topicId: number | null;
  mediaGroupId: string | null;
  constituentMessageIds: number[];
  fields: Array<{ kind: SearchableTelegramFieldKind; value: string; primary: boolean; blockId: string | null }>;
};

/** `strength` breaks ties within a rank: 2 = title/primary field, 1 = topic or hashtag, 0 = body only. */
export type RankedTelegramSearchMatch = BridgeSearchMatch & { rank: number; strength?: number };

export const primaryKinds = new Set<SearchableTelegramFieldKind>(["title", "poll-question", "location", "audio"]);
export const reasonByField: Record<SearchableTelegramFieldKind, BridgeSearchMatchReason> = {
  title: "title", body: "body", caption: "caption", "poll-question": "poll-question",
  "poll-option": "poll-option", location: "location", audio: "audio", document: "document",
  topic: "topic", hashtag: "hashtag",
};
export const scoreRank: Record<BridgeSearchScoreCategory, number> = {
  "message-id": 8, "exact-primary": 7, "exact-token": 5, prefix: 4,
  content: 3, transliteration: 2, fuzzy: 1,
};

/** A field as the index stores it: already normalized (library_search_documents). */
export type StoredSearchField = {
  kind: SearchableTelegramFieldKind;
  normalized: string;
  aliases: string;
  primary: boolean;
  blockId: string | null;
};

export type StoredSearchMatch = RankedTelegramSearchMatch & {
  /** The best field and where in its normalized text the query was found (for the highlight). */
  fieldIndex: number;
  normalizedStart: number;
  normalizedLength: number;
};

export function boundedDistance(first: string, second: string, maximum: number) {
  const left = Array.from(first); const right = Array.from(second);
  if (Math.abs(left.length - right.length) > maximum) return maximum + 1;
  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row]; let rowMinimum = row;
    for (let column = 1; column <= right.length; column += 1) {
      const value = Math.min(current[column - 1] + 1, previous[column] + 1, previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1));
      current[column] = value; rowMinimum = Math.min(rowMinimum, value);
    }
    if (rowMinimum > maximum) return maximum + 1;
    previous = current;
  }
  return previous[right.length];
}

export function tokenBoundaryIncludes(value: string, query: string) { return ` ${value} `.includes(` ${query} `); }
// The query starts where a word starts ("sax" finds "saxmos", not the middle of "tsaxik").
export function startsAtWord(value: string, query: string) { return ` ${value}`.includes(` ${query}`); }
export function escapeRegExp(value: string) { return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"); }
export const numericToken = /^\p{N}+$/u;
// Substring containment that never splits a number ("սաղմոս 1" must not hit "սաղմոս 14").
export function includesWhole(value: string, query: string) {
  if (!/\p{N}/u.test(query)) return value.includes(query);
  return new RegExp(`(?<!\\p{N})${escapeRegExp(query)}(?!\\p{N})`, "u").test(value);
}
// Numbers never prefix-match ("1" must not find 10–19). In multi-word queries a number must
// follow the word before it ("սաղմոս 1"), so verse numbers elsewhere in a text don't match.
/** "հովիվն" / "հովիվը" / "հովիվս" / "հովիվդ" are "հովիվ" with an article. */
export function withArticle(token: string, word: string) {
  return token.length === word.length + 1 && token.startsWith(word) && /[նըսդ]$/u.test(token);
}

export function prefixMatches(normalized: string, tokens: string[], terms: string[]) {
  return terms.every((term, index) => {
    if (!numericToken.test(term)) return tokens.some((token) => token.startsWith(term));
    if (index === 0) return tokens.includes(term);
    return new RegExp(`(?:^| )${escapeRegExp(terms[index - 1])}\\S* ${term}(?: |$)`, "u").test(normalized);
  });
}
export function fuzzyThreshold(token: string) { const length = Array.from(token).length; return length >= 8 ? 2 : length >= 4 ? 1 : 0; }
export function category(rank: number): BridgeSearchScoreCategory {
  if (rank >= 7) return "exact-primary";
  if (rank === 5) return "exact-token";
  if (rank === 4) return "prefix";
  if (rank === 3) return "content";
  if (rank === 2) return "transliteration";
  return "fuzzy";
}

// Ինչ է անում այս ֆայլը. որոնման ընդհանուր տիպերը, միավորները (rank) և փոքր օգնականները (բառի սկիզբ, թվեր, տառասխալի հեռավորություն)։
// Կանչում են shared/telegram-search/ մյուս ֆայլերը։
