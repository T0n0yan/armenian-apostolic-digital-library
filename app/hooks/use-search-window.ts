import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useLocation } from "react-router";
import { loadSearchBody, setSearchOpener } from "../components/search/open-search";

const KEY = "__search";
export type SearchState = { query: string; group: string; scroll: number };
/** `resumed`՝ բացվել է պատմության իր քայլից («հետ» կամ էջի թարմացում)։ */
type Opened = SearchState & { key: string; turn: number; resumed: boolean };

const readKept = (): SearchState | null => (window.history.state as Record<string, SearchState> | null)?.[KEY] ?? null;

/** Գրածը պահվում է պատմության քայլում, որ արդյունքից «հետ» գալիս նույն որոնումը նորից բացվի։ */
export function keepSearchState(state: SearchState) {
  window.history.replaceState({ ...(window.history.state ?? {}), [KEY]: state }, "");
}

/** Որոնման պատուհանի բաց/փակ վիճակը. ուրիշ էջ անցնելիս փակվում է, «հետ»-ով նույն քայլին գալիս՝ նորից բացվում։ */
export function useSearchWindow() {
  const { key } = useLocation();
  const [opened, setOpened] = useState<Opened | null>(null);
  useEffect(() => {
    // flushSync՝ դաշտը պետք է ակտիվանա նույն հպումի մեջ, այլապես iPhone-ը ստեղնաշարը չի բացում
    setSearchOpener((query) => {
      void loadSearchBody();
      flushSync(() => setOpened((now) => ({ query, group: "", scroll: 0, resumed: false, key, turn: (now?.turn ?? 0) + 1 })));
    });
    return () => setSearchOpener(null);
  }, [key]);
  useLayoutEffect(() => {
    const kept = readKept();
    setOpened((now) => (now?.key === key ? now : kept ? { ...kept, resumed: true, key, turn: (now?.turn ?? 0) + 1 } : null));
  }, [key]);
  return { opened, close: useCallback(() => setOpened(null), []) };
}

// Ինչ է անում այս ֆայլը. որոնման պատուհանի վիճակը և կապը «հետ» կոճակի հետ. կանչում է components/search/search-window.tsx-ը։
