import { contentVersionNow } from "../utils/search-state";
import { ArrowUpRight, Search } from "lucide-react";
import { useEffect, useId, useMemo, useState, type RefObject } from "react";

import { normalizeTelegramSearchText, searchAliases } from "../../shared/telegram-search";
import { loadLibrary } from "../utils/library-search";
import { openSearch } from "./search/open-search";
import { foreignSuggestions, indexSuggestionTerms, loadSearchIndex } from "../utils/local-search";

const MAX_SUGGESTIONS = 6;
let termsCache: { key: string; promise: Promise<string[]> } | null = null;

/**
 * Suggestion terms: the sections, common words and every title, from the title index the phone
 * keeps (no request once it has it); the server's list only when the index can't be had.
 */
function loadTerms(categoryId = "") {
  const key = `${contentVersionNow()}:${categoryId}`;
  if (termsCache?.key === key) return termsCache.promise;
  const promise = loadSearchIndex()
    .then((loaded) => {
      if (loaded) {
        const index = loaded.index;
        return indexSuggestionTerms(categoryId ? { ...index, categories: Object.fromEntries(Object.entries(index.categories).filter(([id]) => id === categoryId)), items: index.items.filter((item) => item[3] === categoryId) } : index);
      }
      if (categoryId) return [];
      return fetch("/api/search-suggestions").then((response) => response.ok ? response.json() as Promise<{ terms: string[] }> : { terms: [] }).then((data) => data.terms);
    }).catch(() => { termsCache = null; return []; });
  termsCache = { key, promise };
  return promise;
}

// Latin letters that stand for more than one Armenian letter ("t" is տ or թ, "p" պ or փ…).
const AMBIGUOUS: Array<[string, string]> = [["տ", "թ"], ["պ", "փ"], ["կ", "ք"], ["ր", "ռ"], ["ե", "է"], ["ո", "օ"], ["չ", "ճ"], ["ց", "ծ"]];

function latinVariants(query: string) {
  const variants = new Set([query, ...searchAliases(query)]);
  for (const alias of [...variants]) {
    if (!/\p{Script=Armenian}/u.test(alias)) continue;
    for (const [from, to] of AMBIGUOUS) if (alias.includes(from)) variants.add(alias.replaceAll(from, to));
  }
  return [...variants].slice(0, 16);
}

/**
 * Terms whose words start with what was typed; whole-term prefixes first, then shorter terms.
 * Latin typing ("sax", "aghot") is matched through its Armenian spelling, so the suggestions stay
 * in Armenian.
 */
function rank(terms: string[], typed: string) {
  const query = normalizeTelegramSearchText(typed);
  if (!query) return [];
  const variants = /\p{Script=Latin}/u.test(query) ? latinVariants(query) : [query];
  const scored: Array<{ term: string; score: number }> = [];
  for (const term of terms) {
    const normalized = normalizeTelegramSearchText(term);
    if (!normalized || variants.includes(normalized)) continue;
    let score = -1;
    for (const variant of variants) {
      const s = normalized.startsWith(variant) ? 0 : ` ${normalized}`.includes(` ${variant}`) ? 1 : -1;
      if (s >= 0 && (score < 0 || s < score)) score = s;
    }
    if (score >= 0) scored.push({ term, score });
  }
  return scored
    .sort((left, right) => left.score - right.score || left.term.length - right.term.length)
    .slice(0, MAX_SUGGESTIONS)
    .map(({ term }) => term);
}

/**
 * A Google-style list under a search box: terms and material titles that match what is being
 * typed. Choosing one fills the box and searches right away.
 */
export function SearchSuggestions({ inputRef, onPick, categoryId = "" }: { categoryId?: string; inputRef: RefObject<HTMLInputElement | null>; onPick: (term: string) => void }) {
  const [terms, setTerms] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // English or Russian typing ("prayer", "молитва") suggests the Armenian word it means.
  const suggestions = useMemo(() => [...new Set([...(categoryId ? [] : foreignSuggestions(typed)), ...rank(terms, typed)])].slice(0, MAX_SUGGESTIONS), [terms, typed, categoryId]);
  const listId = useId();
  // Ցուցակը փոխվելիս (նոր տառ, ուշ բեռնված բառեր) ընտրվածը զրոյանում է, որ սխալ բառ չընտրվի։
  useEffect(() => setActive(-1), [suggestions]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    const onFocus = () => { void loadLibrary(); void loadTerms(categoryId).then(setTerms); setTyped(input.value); setOpen(true); };
    const onInput = () => { setTyped(input.value); setOpen(true); setActive(-1); };
    // Let a tap on a suggestion land before the list closes.
    const onBlur = () => window.setTimeout(() => setOpen(false), 160);
    input.addEventListener("focus", onFocus);
    input.addEventListener("input", onInput);
    input.addEventListener("blur", onBlur);
    if (document.activeElement === input) onFocus();
    return () => {
      input.removeEventListener("focus", onFocus);
      input.removeEventListener("input", onInput);
      input.removeEventListener("blur", onBlur);
    };
  }, [inputRef, categoryId]);

  // Բաժնի որոնման վերջին տողը՝ նույն բառը ամբողջ կայքում
  const whole = Boolean(categoryId) && typed.trim().length > 1;
  const count = suggestions.length + (whole ? 1 : 0);
  const visible = open && count > 0;
  // Screen reader-ի համար (TalkBack, VoiceOver) դաշտը combobox է. նա գիտի, որ ցուցակ կա, և կարդում է
  // սլաքներով ընտրված բառը (`aria-activedescendant`)։ Focus-ը միշտ մնում է դաշտում։
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", listId);
    input.setAttribute("aria-expanded", String(visible));
    if (visible && active >= 0) input.setAttribute("aria-activedescendant", `${listId}-${active}`);
    else input.removeAttribute("aria-activedescendant");
  }, [inputRef, listId, visible, active]);
  useEffect(() => () => {
    const input = inputRef.current;
    if (!input) return;
    for (const name of ["role", "aria-autocomplete", "aria-controls", "aria-expanded", "aria-activedescendant"]) input.removeAttribute(name);
  }, [inputRef]);

  useEffect(() => {
    const input = inputRef.current;
    if (!input || !visible) return;
    const onKey = (event: KeyboardEvent) => {
      // Հեռախոսի ստեղնաշարը բառը դեռ հավաքում է (Gboard). սլաքները և Enter-ը նրանն են։
      if (event.isComposing) return;
      if (event.key === "ArrowDown") { event.preventDefault(); setActive((index) => (index + 1) % count); }
      else if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => (index <= 0 ? count : index) - 1); }
      // Առաջին Esc-ը փակում է միայն ցուցակը. գրածը չի ջնջվում, որոնումը բաց է մնում։
      else if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); setActive(-1); }
      else if (event.key === "Enter" && whole && active === suggestions.length) { event.preventDefault(); searchAll(); }
      else if (event.key === "Enter" && suggestions[active]) { event.preventDefault(); pick(suggestions[active]); }
    };
    input.addEventListener("keydown", onKey);
    return () => input.removeEventListener("keydown", onKey);
  });

  function searchAll() {
    setOpen(false);
    if (!openSearch(typed)) window.location.assign(`/search?q=${encodeURIComponent(typed.trim())}`);
  }

  function pick(term: string) {
    const input = inputRef.current;
    if (input) input.value = term;
    setTyped(term);
    setOpen(false);
    onPick(term);
  }

  if (!visible) return null;
  return (
    // Տարբերակները կոճակներ չեն (Tab-ով չեն ընտրվում). ընտրում են մատով, մկնիկով կամ դաշտից սլաքներով։
    <ul id={listId} className="search-suggestions absolute inset-x-0 top-[calc(100%+6px)] z-30 m-0 grid list-none gap-0.5 overflow-hidden rounded-button border border-edge paper-sheet p-1.5 text-left shadow-[0_18px_44px_rgb(40_20_10/22%)]" role="listbox" aria-label="Հուշումներ">
      {suggestions.map((term, index) => (
        <li
          key={term}
          id={`${listId}-${index}`}
          role="option"
          aria-selected={index === active}
          className={`flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-control border-0 bg-transparent px-3 text-left text-[0.9062rem] text-ink hover:bg-subtle ${index === active ? "bg-subtle" : ""}`}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => pick(term)}
        >
          <Search aria-hidden="true" size={15} className="shrink-0 text-faint" />
          <span className="line-clamp-1">{term}</span>
        </li>
      ))}
      {whole ? (
        <li id={`${listId}-${suggestions.length}`} role="option" aria-selected={active === suggestions.length} onMouseDown={(event) => event.preventDefault()} onClick={searchAll}
          className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control px-3 text-[0.9062rem] font-semibold text-gold-bright hover:bg-subtle ${active === suggestions.length ? "bg-subtle" : ""}`}>
          <ArrowUpRight aria-hidden="true" size={16} className="shrink-0" /> Որոնել ամբողջ կայքում
        </li>
      ) : null}
    </ul>
  );
}

// Ինչ է անում այս ֆայլը. որոնման դաշտի տակ բացվող առաջարկները. կանչում է section-header.tsx-ը (բաժինների որոնումը)։
