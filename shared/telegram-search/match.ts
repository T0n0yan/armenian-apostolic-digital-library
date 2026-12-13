import type { BridgeSearchHit, BridgeSearchMatchReason, BridgeSearchScoreCategory } from "../telegram-bridge-contract";
import {
  boundedDistance, category, escapeRegExp, fuzzyThreshold, includesWhole, numericToken, prefixMatches, reasonByField, scoreRank, startsAtWord, tokenBoundaryIncludes, withArticle,
  type ParsedTelegramSearchQuery, type RankedTelegramSearchMatch, type SearchableTelegramDocument, type StoredSearchField, type StoredSearchMatch,
} from "./common";
import { locateSearchHit } from "./locate";
import { foldSpelling, normalizeTelegramSearchText, searchAliases } from "./spelling";

export function matchSearchableTelegramDocument(document: SearchableTelegramDocument, query: ParsedTelegramSearchQuery): RankedTelegramSearchMatch | null {
  if (!query.normalized || query.messageIdIntent) return null;
  const parsed = { ...query, normalized: foldSpelling(query.normalized), tokens: query.tokens.map(foldSpelling) };
  let bestRank = 0; const reasons = new Set<BridgeSearchMatchReason>(); let usedTransliteration = false; let usedFuzzy = false;
  let bestHit: BridgeSearchHit | undefined; let strength = 0;
  for (const field of document.fields) {
    const normalized = foldSpelling(normalizeTelegramSearchText(field.value));
    if (!normalized) continue;
    const tokens = normalized.split(" ").filter(Boolean).slice(0, 256);
    let fieldRank = 0;
    if (normalized === parsed.normalized && field.primary) fieldRank = 7;
    else if (tokenBoundaryIncludes(normalized, parsed.normalized)) fieldRank = 5;
    // The word with an article ending ("հովիվն", "հովիվը", "Աստծուս") is the same word.
    else if (parsed.tokens.length === 1 && tokens.some((token) => withArticle(token, parsed.tokens[0]))) fieldRank = 5;
    else if (parsed.tokens.length && prefixMatches(normalized, tokens, parsed.tokens)) fieldRank = 4;
    // Inside a word only for longer queries; a short one ("սաղ") would hit unrelated words.
    else if (Array.from(parsed.normalized).length >= 4 && includesWhole(normalized, parsed.normalized)) fieldRank = 3;
    if (!fieldRank) {
      const fieldAliases = searchAliases(normalized); const queryVariants = [parsed.normalized, ...parsed.aliases];
      if (parsed.aliases.length > 0 && (
        fieldAliases.some((alias) => queryVariants.some((query) => startsAtWord(alias, query))) ||
        parsed.aliases.some((alias) => startsAtWord(normalized, alias)))) {
        fieldRank = 2; usedTransliteration = true;
      }
    }
    if (!fieldRank && parsed.tokens.length > 0 && parsed.tokens.every((term) => {
      const threshold = fuzzyThreshold(term);
      return threshold > 0 && tokens.some((token) => boundedDistance(term, token, threshold) <= threshold);
    })) { fieldRank = 1; usedFuzzy = true; }
    if (fieldRank) {
      reasons.add(reasonByField[field.kind]);
      const hit = locateSearchHit(field.value, field.kind, field.blockId, parsed, fieldRank);
      if (fieldRank > bestRank || (fieldRank === bestRank && hit && (
        !bestHit || (bestHit.blockId === null && hit.blockId !== null) ||
        (bestHit.blockId === hit.blockId && hit.start < bestHit.start)
      ))) bestHit = hit ?? bestHit;
      const fieldStrength = field.primary ? 2 : field.kind === "topic" || field.kind === "hashtag" ? 1 : 0;
      if (fieldRank > bestRank) strength = fieldStrength;
      else if (fieldRank === bestRank) strength = Math.max(strength, fieldStrength);
      bestRank = Math.max(bestRank, fieldRank);
    }
  }
  if (!bestRank) return null;
  if (usedTransliteration && bestRank <= 2) reasons.add("transliteration");
  if (usedFuzzy && bestRank === 1) reasons.add("fuzzy");
  return { scoreCategory: category(bestRank), reasons: [...reasons], rank: bestRank, strength, hit: bestHit };
}

/**
 * A word without its ending, for finding its other forms: "խաղաղություն" → "խաղաղությ" (finds
 * "խաղաղության"), "աղոթք" → "աղոթ". Short words and numbers stay whole.
 */
export function searchStem(term: string) {
  const letters = Array.from(term);
  if (letters.length < 4 || numericToken.test(term)) return term;
  return letters.slice(0, letters.length >= 10 ? -3 : letters.length >= 7 ? -2 : -1).join("");
}

const ARTICLE_ENDINGS = ["ն", "ը", "ս", "դ"];

/**
 * matchSearchableTelegramDocument for text the index has already normalized: the same ranks
 * (exact, whole word, word start, inside a word, Latin spelling), without typo matching and
 * without normalizing the text again, so it stays cheap enough for the free plan's CPU budget
 * on the server and for the whole library on a phone.
 */
export function matchStoredSearchFields(fields: StoredSearchField[], query: ParsedTelegramSearchQuery): StoredSearchMatch | null {
  if (!query.normalized || query.messageIdIntent) return null;
  const phrase = foldSpelling(query.normalized);
  const terms = query.tokens.map(foldSpelling);
  const variants = [phrase, ...query.aliases];
  let best: StoredSearchMatch | null = null;
  const reasons = new Set<BridgeSearchMatchReason>();
  fields.forEach((field, fieldIndex) => {
    const normalized = foldSpelling(field.normalized);
    if (!normalized) return;
    let rank = 0; let start = -1; let length = phrase.length;
    const padded = ` ${normalized} `;
    if (normalized === phrase && field.primary) { rank = 7; start = 0; }
    else if (padded.includes(` ${phrase} `)) { rank = 5; start = padded.indexOf(` ${phrase} `); }
    else if (terms.length === 1 && ARTICLE_ENDINGS.some((ending) => padded.includes(` ${phrase}${ending} `))) {
      rank = 5; start = Math.max(0, ...ARTICLE_ENDINGS.map((ending) => padded.indexOf(` ${phrase}${ending} `)));
    } else if (terms.length && terms.every((term, index) => {
      if (!numericToken.test(term)) return padded.includes(` ${term}`);
      if (index === 0) return padded.includes(` ${term} `);
      return new RegExp(`(?:^| )${escapeRegExp(terms[index - 1])}\\S* ${term}(?: |$)`, "u").test(normalized);
    })) { rank = 4; start = padded.indexOf(` ${terms[0]}`); length = terms[0].length; }
    else if (Array.from(phrase).length >= 4 && includesWhole(normalized, phrase)) { rank = 3; start = normalized.indexOf(phrase) + 1; }
    else if (query.aliases.length && (
      variants.some((variant) => startsAtWord(field.aliases, variant)) ||
      query.aliases.some((alias) => startsAtWord(normalized, alias)))) { rank = 2; start = 0; length = 0; }
    // Another ending of the same word ("խաղաղություն" → "խաղաղության"), the cheap stand-in for
    // typo matching.
    else if (terms.length && terms.every((term) => padded.includes(` ${searchStem(term)}`))) {
      rank = 1;
      const stem = searchStem(terms[0]);
      start = padded.indexOf(` ${stem}`); length = stem.length;
    }
    if (!rank) return;
    reasons.add(reasonByField[field.kind]);
    const strength = field.primary ? 2 : field.kind === "topic" || field.kind === "hashtag" ? 1 : 0;
    // The padded text has one extra space in front.
    const normalizedStart = Math.max(0, start - 1);
    if (!best || rank > best.rank || (rank === best.rank && strength > (best.strength ?? 0))) {
      best = { scoreCategory: category(rank), reasons: [], rank, strength, fieldIndex, normalizedStart, normalizedLength: length };
    }
  });
  if (!best) return null;
  const match = best as StoredSearchMatch;
  if (match.rank === 2) reasons.add("transliteration");
  if (match.rank === 1) reasons.add("fuzzy");
  match.reasons = [...reasons];
  return match;
}

export function messageIdSearchMatch(messageId: number): RankedTelegramSearchMatch {
  return { scoreCategory: "message-id", reasons: ["telegram-id"], matchedMessageId: messageId, rank: scoreRank["message-id"] };
}

export function matchSearchableText(value: string, parsed: ParsedTelegramSearchQuery) {
  return matchSearchableTelegramDocument({
    chatId: "", messageId: 0, topicId: null, mediaGroupId: null, constituentMessageIds: [],
    fields: [{ kind: "body", value, primary: false, blockId: null }],
  }, parsed);
}

export function searchScoreRank(value: BridgeSearchScoreCategory) { return scoreRank[value]; }

// Ինչ է անում այս ֆայլը. որոնման համընկնումը և դրա միավորը (rank)՝ ամբողջական տեքստի և արդեն նորմալացված ինդեքսի համար։
// Կանչում է shared/telegram-search.ts-ը։
