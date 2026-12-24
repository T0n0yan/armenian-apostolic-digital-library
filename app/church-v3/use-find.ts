import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { loadChurchIndex, readUrlQuery, writeUrlQuery } from "../components/church/search-hooks";
import { useSearchResults } from "../components/church/search-results";

/** Որտեղ է բացվում որոնումը. sheet՝ սլայդի արկղը, head՝ վերևի տողը, float՝ լողացող տողը։ */
export type FindPlace = "sheet" | "head" | "float";
export type Find = { at: FindPlace | null; query: string; turn: number; show: (at: FindPlace, query?: string) => void; close: () => void };
type State = { at: FindPlace | null; query: string; turn: number; path: string };

/** Ամբողջ բաժնի մեկ որոնումը. միշտ բաց է ամենաշատը մեկ դաշտ, ուրիշ էջ անցնելիս փակվում է։ */
export function useFind(): Find {
  const { pathname } = useLocation();
  const [state, setState] = useState<State>({ at: null, query: "", turn: 0, path: pathname });
  const show = useCallback((at: FindPlace, query?: string) => {
    loadChurchIndex().catch(() => null);
    setState((now) => ({ at, path: pathname, query: query ?? "", turn: query === undefined ? now.turn : now.turn + 1 }));
  }, [pathname]);
  const close = useCallback(() => { writeUrlQuery(""); setState((now) => ({ ...now, at: null, query: "" })); }, []);
  // ?q= հասցեով (կայքի ընդհանուր որոնումից) բացված էջը միանգամից ցույց է տալիս արդյունքները
  useEffect(() => {
    const query = readUrlQuery();
    if (!query) return;
    const stage = document.querySelector<HTMLElement>(".v3-stage:not([data-off])");
    show(!stage || (stage.clientHeight <= 520 && stage.clientWidth > stage.clientHeight) ? "head" : "sheet", query);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- միայն էջը բացելիս
  return { at: state.path === pathname ? state.at : null, query: state.query, turn: state.turn, show, close };
}

/** Մեկ դաշտի վարքը՝ գրածը, արդյունքները, մաքրելն ու փակելը։ */
export function useFindBox(find: Find, place: FindPlace) {
  const on = find.at === place;
  const [query, setQuery] = useState(find.query);
  if (!on && query) setQuery(""); // փակվեց (նաև կողքը սեղմելով). հաջորդ անգամ դատարկից սկսել
  const input = useRef<HTMLInputElement>(null);
  const before = useRef<HTMLElement | null>(null);
  // Focus-ը նույն հպումի մեջ է, այլապես iPhone-ը ստեղնաշարը չի բացում
  useLayoutEffect(() => {
    if (!on || document.activeElement === input.current) return;
    before.current = document.activeElement as HTMLElement | null;
    input.current?.focus({ preventScroll: true });
  }, [on]);
  // Հասցեն՝ դադարից հետո, մաքրելիս՝ միանգամից
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => writeUrlQuery(query), query.trim() ? 300 : 0);
    return () => clearTimeout(timer);
  }, [on, query]);
  /** `keys`՝ փակեցին ստեղնաշարով. միայն այդ դեպքում ենք ընտրությունը վերադարձնում կոճակին (հպումից հետո դրա շուրջ շրջանակ էր մնում)։ */
  const close = (keys = false) => {
    input.current?.blur();
    find.close();
    if (keys && before.current?.isConnected) before.current.focus({ preventScroll: true });
  };
  const pick = (value: string) => { setQuery(value); input.current?.focus({ preventScroll: true }); };
  const { field, list } = useSearchResults(query, pick, () => close());
  return { on, query, setQuery, input, field, list, pick, close };
}
export type FindBox = ReturnType<typeof useFindBox>;

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի որոնման վիճակը. օգտագործում են experience.tsx-ը, find.tsx-ը և find-sheet.tsx-ը։
