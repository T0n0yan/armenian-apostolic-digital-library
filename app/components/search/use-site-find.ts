import { useEffect, useMemo, useState } from "react";
import type { SearchMaterial } from "../../data/search-materials";
import { findInChurch } from "../../utils/church-find";
import type { FindIndex } from "../../utils/church-find-core";
import { loadLibrary, searchLibrary, type Library } from "../../utils/library-search";
import { correctOnPhone } from "../../utils/search-phone";
import { mergeFound, type FindRow } from "../../utils/site-find";
import { loadChurchIndex } from "../church/search-hooks";
import { useFoundNearby } from "./use-found-nearby";

/** Սերվերի պատրաստած արդյունքը՝ ուղիղ բացված /search?q=… էջի համար, մինչև հեռախոսը պատրաստ լինի։ */
export type ServerFound = { query: string; materials: SearchMaterial[]; notes: FindRow[] };
export type Dates = { from: string; to: string };

// Բեռնվածը մնում է հիշողության մեջ, որ երկրորդ բացումը և «հետ»-ը ակնթարթային լինեն
const kept: { library: Library | null; church: FindIndex | null } = { library: null, church: null };
const TYPING_MS = 140;

/** Բեռնում է որոնման տվյալները. false՝ գրադարանը չբեռնվեց, պատասխանում է սերվերը։ */
function useSearchData() {
  const [data, setData] = useState({ ...kept, failed: false, churchFailed: false });
  useEffect(() => {
    let alive = true;
    const show = () => { if (alive) setData((now) => ({ ...now, ...kept })); };
    void loadLibrary().then((library) => { if (library) { kept.library = library; show(); } else if (alive) setData((now) => ({ ...now, failed: true })); });
    loadChurchIndex().then((church) => { kept.church = church; show(); }).catch(() => { if (alive) setData((now) => ({ ...now, churchFailed: true })); });
    return () => { alive = false; };
  }, []);
  return data;
}

/** Երբ տեքստերը հեռախոս չհասան, գրադարանը որոնում է սերվերը։ */
function useServerFallback(query: string, active: boolean) {
  const [answer, setAnswer] = useState<{ query: string; materials: SearchMaterial[] } | null>(null);
  useEffect(() => {
    if (!active || query.length < 2) return;
    const controller = new AbortController();
    void fetch(`/api/search-page?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() as Promise<{ materials: SearchMaterial[] }> : { materials: [] }))
      .catch(() => ({ materials: [] }))
      .then(({ materials }) => { if (!controller.signal.aborted) setAnswer({ query, materials }); });
    return () => controller.abort();
  }, [query, active]);
  return answer?.query === query ? answer.materials : null;
}

/** Ամբողջ կայքի որոնումը՝ գրելու ընթացքում։ `result` null՝ դեռ փնտրում ենք։ */
export function useSiteFind(typed: string, dates: Dates, server?: ServerFound | null) {
  const wanted = typed.trim();
  const [query, setQuery] = useState(wanted);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(wanted), wanted ? TYPING_MS : 0);
    return () => clearTimeout(timer);
  }, [wanted]);
  const { library, church, failed, churchFailed } = useSearchData();
  const fallback = useServerFallback(query, failed);
  const nearby = useFoundNearby(query);
  const { from, to } = dates;

  const local = useMemo(() => (library && query ? searchLibrary(library, query, { from, to }) : null), [library, query, from, to]);
  const inChurch = useMemo(() => (church && query && !from && !to ? findInChurch(church, query) : null), [church, query, from, to]);
  const ready = server?.query === query ? server : null;
  const materials = local ?? fallback ?? ready?.materials ?? null;
  const { places, notes, pending } = nearby;
  const result = useMemo(() => (materials && query ? mergeFound(query, { materials, church: inChurch, places: from || to ? [] : places, notes: from || to ? [] : notes.length ? notes : ready?.notes ?? [] }) : null), [materials, query, inChurch, places, notes, ready, from, to]);
  const nothing = Boolean(result && !result.best && !result.rows.length);
  const help = useMemo(() => (library && local && query && !from && !to ? correctOnPhone(library, query, local) : { armenian: "", words: [] }), [library, local, query, from, to]);

  // Ոչինչ չգտած հարցումը (միայն բառը, անանուն) պահվում է, որ հետո ավելացնենք բառեր կամ բովանդակություն
  const settled = nothing && !pending && Boolean(church) && !from && !to;
  useEffect(() => {
    if (!settled || query.length < 2) return;
    const timer = setTimeout(() => {
      const body = new FormData();
      body.set("q", query);
      body.set("where", "site");
      fetch("/api/church-index", { method: "POST", body }).catch(() => null);
    }, 1500);
    return () => clearTimeout(timer);
  }, [settled, query]);

  return { query, result: nothing && (pending || (!church && !churchFailed && !ready)) ? null : result, help };
}

/** Պատրաստի թեմայի էջը՝ ճիշտ վերնագրով, որ սկզբի տողերը միանգամից բացեն այն։ */
export function pageTitled(title: string) {
  const { library, church } = kept;
  const same = (value: string) => value.trim().toLocaleLowerCase("hy") === title.toLocaleLowerCase("hy");
  return library?.loaded.index.items.find((item) => same(item[2]))?.[1] ?? church?.entries.find((entry) => same(entry.doc.title))?.doc.href ?? null;
}

// Ինչ է անում այս ֆայլը. ընդհանուր որոնման ուղեղը՝ տվյալները, արդյունքը և առաջարկները. կանչում են search-body.tsx-ը և search-start.tsx-ը։
