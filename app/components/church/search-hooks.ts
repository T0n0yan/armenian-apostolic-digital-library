import { useEffect, useMemo, useState } from "react";
import { buildFindIndex, type FindIndex } from "../../utils/church-find-core";
import { findInChurch } from "../../utils/church-find";
import { suggestQuery } from "../../utils/church-suggest";
import { yerevanDay } from "../../utils/liturgy";

// ——— Ինդեքսը (բեռնվում է մեկ անգամ՝ 🔍 սեղմելիս կամ էջի պարապ պահին) ———

let indexPromise: Promise<FindIndex> | null = null;

export function loadChurchIndex() {
  indexPromise ??= fetch("/api/church-index")
    .then((response) => { if (!response.ok) throw new Error(String(response.status)); return response.json() as Promise<{ docs: Parameters<typeof buildFindIndex>[0]; feasts: Parameters<typeof buildFindIndex>[1] }>; })
    .then(({ docs, feasts = [] }) => {
      const today = yerevanDay();
      return buildFindIndex(docs, feasts.filter((feast) => feast.day >= today));
    })
    .catch((error) => { indexPromise = null; throw error; });
  return indexPromise;
}

/** Ինդեքսը նախապես բեռնել (որ 🔍-ից հետո արդյունքը ակնթարթային լինի), բայց էջի նկարներից ու տառերից հետո։ */
export function usePreloadChurchIndex() {
  useEffect(() => {
    let timer = 0;
    const later = () => { timer = window.setTimeout(() => { loadChurchIndex().catch(() => null); }, 2500); };
    if (document.readyState === "complete") later(); else window.addEventListener("load", later, { once: true });
    return () => { window.removeEventListener("load", later); window.clearTimeout(timer); };
  }, []);
}

/**
 * Որոնում բրաուզերում. արդյունքը հաշվվում է նույն պահին (մի քանի մվ), ուստի նախորդ հարցման
 * արդյունքները կամ քանակը երբեք չեն երևում նոր հարցման տակ։ null՝ ինդեքսը դեռ բեռնվում է։
 */
export function useChurchFind(query: string, active = true) {
  const [index, setIndex] = useState<FindIndex | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!active || index) return;
    let alive = true;
    loadChurchIndex().then((value) => { if (alive) setIndex(value); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [active, index]);
  const result = useMemo(() => (index && query.trim() ? findInChurch(index, query) : null), [index, query]);
  // «Գուցե նկատի ունեիք…»՝ երբ ոչինչ կամ շատ քիչ է գտնվել (ուղղվածը պետք է ավելին գտնի)
  const suggestion = useMemo(() => (index && result && result.hits.length <= 3 && !result.intent ? suggestQuery(index, query, result.hits.length) : null), [index, result, query]);
  return { ready: Boolean(index), failed, result, suggestion };
}

export function readUrlQuery() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("q") ?? "";
}

/** Հասցեում ?q= (առանց նավարկության, որ էջը նորից չբեռնվի)։ */
export function writeUrlQuery(value: string) {
  const url = new URL(window.location.href);
  if (value.trim()) url.searchParams.set("q", value); else url.searchParams.delete("q");
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}

// Ինչ է անում այս ֆայլը. Կարգերի որոնման ինդեքսի բեռնումը և հուկը (useChurchFind), հասցեի ?q=-ն.
// կանչում են church-v3/use-find.ts-ը, church-v3/experience.tsx-ը, search-results.tsx-ը, components/search/use-site-find.ts-ը և routes/search.tsx-ը։
