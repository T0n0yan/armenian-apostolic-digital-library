import type { BridgeSearchHit, BridgeSearchHitSource } from "../telegram-bridge-contract";
import { boundedDistance, fuzzyThreshold, type ParsedTelegramSearchQuery, type SearchableTelegramFieldKind, type StoredSearchField, type StoredSearchMatch } from "./common";
import { armenianToLatin, foldOrthographyItems, foldSpelling, foldedMatches, latinToArmenian } from "./spelling";

/**
 * The highlight for a stored match, found near where the normalized text placed it: only a window
 * of the original text is mapped, never a whole long text.
 */
export function locateStoredSearchHit(value: string, field: StoredSearchField, query: ParsedTelegramSearchQuery, match: StoredSearchMatch): BridgeSearchHit | undefined {
  const parsed = { ...query, normalized: foldSpelling(query.normalized), tokens: query.tokens.map(foldSpelling) };
  // Short texts (titles, captions) get the exact mapping; it costs too much for a long body.
  if (value.length <= 600) return locateSearchHit(value, field.kind, field.blockId, parsed, Math.max(match.rank, 2));
  const ratio = field.normalized.length ? match.normalizedStart / field.normalized.length : 0;
  const around = Math.round(ratio * value.length);
  const from = Math.max(0, around - 400);
  const window = value.slice(from, Math.min(value.length, around + 400));
  // Հին/նոր ուղղագրությունը համեմատվում է (անիրավ = անիրաւ). առաջինը՝ ամբողջ արտահայտությունը, հետո՝ բառերը։
  for (const candidate of [parsed.normalized, ...parsed.tokens].filter(Boolean)) {
    const inWindow = foldedMatches(window, candidate)[0];
    // Պատուհանից դուրս (դիրքը մոտավոր է)՝ ամբողջ տեքստում։
    const found = inWindow ? { start: inWindow.start + from, end: inWindow.end + from } : foldedMatches(value, candidate)[0];
    if (!found) continue;
    const start = found.start;
    const length = found.end - found.start;
    return { source: sourceFor(field.kind), blockId: field.blockId, start, length, ...snippetFor(value, start, length) };
  }
  return undefined;
}

type NormalizedMap = { text: string; starts: number[]; ends: number[] };

function normalizedWithOriginalMap(value: string): NormalizedMap {
  const characters: Array<{ value: string; start: number; end: number }> = [];
  let offset = 0;
  for (const original of value) {
    const start = offset; offset += original.length;
    let normalized = original.normalize("NFKC").replace(/[\u0300-\u036f\u200B-\u200D\uFEFF]/gu, "").toLocaleLowerCase("hy-AM");
    if (/[՚-՟]/u.test(normalized)) normalized = "";
    else if (/[^\p{L}\p{N}]/u.test(normalized)) normalized = " ";
    for (const part of normalized) characters.push({ value: part, start, end: offset });
  }
  const collapsed: typeof characters = [];
  for (const character of characters) {
    if (character.value === " " && (collapsed.length === 0 || collapsed.at(-1)?.value === " ")) continue;
    collapsed.push(character);
  }
  while (collapsed[0]?.value === " ") collapsed.shift();
  while (collapsed.at(-1)?.value === " ") collapsed.pop();
  const equivalent: typeof characters = [];
  for (let index = 0; index < collapsed.length; index += 1) {
    if (collapsed[index]?.value === "ե" && collapsed[index + 1]?.value === "ւ") {
      equivalent.push({ value: "և", start: collapsed[index].start, end: collapsed[index + 1].end });
      index += 1;
    } else equivalent.push(collapsed[index]);
  }
  const folded = foldOrthographyItems(equivalent);
  return { text: folded.map((item) => item.value).join(""), starts: folded.map((item) => item.start), ends: folded.map((item) => item.end) };
}

function sourceFor(kind: SearchableTelegramFieldKind): BridgeSearchHitSource {
  if (kind === "body") return "content";
  if (kind === "poll-question" || kind === "poll-option") return "poll";
  return kind;
}

function snippetFor(value: string, start: number, length: number) {
  const maximum = 260;
  let snippetStart = Math.max(0, start - 90);
  let snippetEnd = Math.min(value.length, start + length + 150);
  while (snippetStart > 0 && !/\s/u.test(value[snippetStart - 1]) && start - snippetStart < 120) snippetStart -= 1;
  while (snippetEnd < value.length && !/\s/u.test(value[snippetEnd]) && snippetEnd - start < 180) snippetEnd += 1;
  if (snippetEnd - snippetStart > maximum) snippetEnd = snippetStart + maximum;
  const prefix = snippetStart > 0 ? "…" : "";
  return {
    snippet: `${prefix}${value.slice(snippetStart, snippetEnd)}${snippetEnd < value.length ? "…" : ""}`,
    snippetStart,
    snippetMatchStart: prefix.length + start - snippetStart,
    snippetMatchLength: length,
  };
}

export function locateSearchHit(value: string, kind: SearchableTelegramFieldKind, blockId: string | null, parsed: ParsedTelegramSearchQuery, rank: number): BridgeSearchHit | undefined {
  const mapped = normalizedWithOriginalMap(value);
  let normalizedStart = -1; let normalizedLength = 0;
  const directCandidates = [parsed.normalized, ...parsed.tokens].filter(Boolean).sort((a, b) => b.length - a.length);
  if (rank >= 3) {
    for (const candidate of directCandidates) {
      // Highlight where a word starts with the query; inside a word only for longer queries
      // (the same rule the matching uses), so "սա" marks "Սաղմոս", not the middle of "Եսայի".
      const atWord = ` ${mapped.text}`.indexOf(` ${candidate}`);
      const index = atWord >= 0 ? atWord : Array.from(candidate).length >= 4 ? mapped.text.indexOf(candidate) : -1;
      if (index >= 0) { normalizedStart = index; normalizedLength = candidate.length; break; }
    }
  }
  if (normalizedStart < 0) {
    const tokenPattern = /[^\s]+/gu; let tokenMatch: RegExpExecArray | null; let bestDistance = Number.POSITIVE_INFINITY;
    while ((tokenMatch = tokenPattern.exec(mapped.text))) {
      const token = tokenMatch[0];
      const variants = rank === 2 ? [armenianToLatin(token), latinToArmenian(token), token] : [token];
      for (const query of [parsed.normalized, ...parsed.aliases, ...parsed.tokens]) {
        for (const variant of variants) {
          const threshold = rank === 1 ? fuzzyThreshold(query) : 0;
          const distance = rank === 1 ? boundedDistance(query, variant, threshold) : (variant.includes(query) || query.includes(variant) ? 0 : threshold + 1);
          if (distance <= threshold && distance < bestDistance) {
            bestDistance = distance; normalizedStart = tokenMatch.index; normalizedLength = token.length;
          }
        }
      }
    }
  }
  if (normalizedStart < 0 || normalizedLength <= 0) return undefined;
  const start = mapped.starts[normalizedStart];
  const end = mapped.ends[Math.min(mapped.ends.length - 1, normalizedStart + normalizedLength - 1)];
  if (start === undefined || end === undefined || end <= start) return undefined;
  return { source: sourceFor(kind), blockId, start, length: end - start, ...snippetFor(value, start, end - start) };
}

// Ինչ է անում այս ֆայլը. գտնված բառի տեղը բնօրինակ տեքստում (ընդգծման համար) և դրա շուրջի հատվածը (snippet)։
// Կանչում են shared/telegram-search/match.ts-ը և shared/telegram-search.ts-ը։
