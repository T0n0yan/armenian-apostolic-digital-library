import { useEffect, useState } from "react";
import type { SearchMaterial } from "../../data/search-materials";
import type { Highlight } from "../../utils/highlights";
import { rootSearchState } from "../../utils/search-state";
import { materialRow, NOTES_GROUP, type FindRow, type FoundPlace } from "../../utils/site-find";

type Nearby = { places: FoundPlace[]; notes: FindRow[] };
const NOTHING: Nearby = { places: [], notes: [] };
// Վերջին պատասխանը. «հետ» գալիս նույն ցուցակը միանգամից է երևում
let last: { query: string; found: Nearby } = { query: "", found: NOTHING };

const json = <T,>(url: string, signal: AbortSignal, empty: T) =>
  fetch(url, { signal }).then((response) => (response.ok ? response.json() as Promise<T> : empty)).catch(() => empty);

function highlightRow(item: Highlight, position: number): FindRow {
  return {
    key: `highlight-${item.id}`, href: `${item.path}?hl=${encodeURIComponent(item.id)}`, group: NOTES_GROUP, section: `Իմ նշումից · ${item.title}`,
    title: `«${item.quote}»`, titleMarks: [], text: item.note || item.answer, textMarks: [], icon: { type: "note" }, find: "", score: 0.55 - position * 0.01,
  };
}

/** Սրբավայրերը և մուտք գործածի նշումները սերվերից են. հարցվում են միայն, երբ մարդը մի պահ չի գրում։ */
export function useFoundNearby(query: string) {
  const [answer, setAnswer] = useState(last);
  useEffect(() => {
    if (query.length < 2 || last.query === query) { setAnswer(last); return; }
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(() => {
      const q = encodeURIComponent(query);
      const mine = rootSearchState().signedIn;
      void Promise.all([
        json<{ places: FoundPlace[] }>(`/api/places-search?q=${q}`, signal, { places: [] }),
        mine ? json<{ materials: SearchMaterial[] }>(`/api/search-notes?q=${q}`, signal, { materials: [] }) : { materials: [] },
        mine ? json<{ highlights?: Highlight[] }>(`/api/highlights?q=${q}`, signal, {}) : {} as { highlights?: Highlight[] },
      ]).then(([{ places }, { materials }, { highlights = [] }]) => {
        if (signal.aborted) return;
        last = { query, found: { places, notes: [...materials.map((material, place) => materialRow(material, place, query)), ...highlights.map(highlightRow)] } };
        setAnswer(last);
      });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);
  return { ...(answer.query === query ? answer.found : NOTHING), pending: query.length >= 2 && answer.query !== query };
}

// Ինչ է անում այս ֆայլը. ընդհանուր որոնման սրբավայրերը և անձնական նշումները. կանչում է use-site-find.ts-ը։
