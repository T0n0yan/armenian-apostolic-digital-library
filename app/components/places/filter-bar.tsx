import { Check, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { MapPlace, PlacesShown } from "../places-map";
import { PLACE_KINDS } from "../../utils/places";

type FilterBarProps = {
  signedIn: boolean; visited: Set<string>; show: PlacesShown; setShow: (value: PlacesShown) => void;
  filtered: MapPlace[]; shownCount: number; total: number;
  allProvinces: string[]; provinces: Set<string>; setProvinces: (next: Set<string>) => void;
  allKinds: Array<keyof typeof PLACE_KINDS>; kinds: Set<string>; setKinds: (next: Set<string>) => void;
};

const toggleIn = (set: Set<string>, value: string, update: (next: Set<string>) => void) => {
  const next = new Set(set);
  if (next.has(value)) next.delete(value); else next.add(value);
  update(next);
};

const chip = (active: boolean, label: string, onClick: () => void) => (
  <button key={label} type="button" aria-pressed={active} onClick={onClick}
    className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[0.7812rem] font-semibold transition-colors ${active ? "border-[rgb(217_181_111/70%)] bg-[rgb(217_181_111/18%)] text-gold-bright" : "border-edge bg-subtle text-muted"}`}>
    <span className={`grid size-4 place-items-center rounded-chip border ${active ? "border-gold-bright bg-gold-bright text-[#2a1708]" : "border-current"}`}>{active ? <Check aria-hidden="true" size={11} strokeWidth={3} /> : null}</span>
    {label}
  </button>
);

/** One bar above the map: all / visited / not yet (each shows just those), and the filters. */
export function FilterBar({ signedIn, visited, show, setShow, filtered, shownCount, total, allProvinces, provinces, setProvinces, allKinds, kinds, setKinds }: FilterBarProps) {
  // Filters: provinces and kinds ticked (none ticked: all of them).
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterBox = useRef<HTMLDivElement>(null);
  // A tap anywhere outside the bar and its panel closes the filters.
  useEffect(() => {
    if (!filtersOpen) return;
    const outside = (event: PointerEvent) => { if (filterBox.current && !filterBox.current.contains(event.target as Node)) setFiltersOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [filtersOpen]);
  const filterCount = provinces.size + kinds.size;
  const been = filtered.filter((place) => visited.has(place.id)).length;
  // One segment of the bar above the map: its count and what it shows.
  const segment = (value: PlacesShown, count: number, label: string, color: string) => (
    <button type="button" aria-pressed={show === value} onClick={() => setShow(value)}
      className={`grid min-w-0 flex-1 cursor-pointer place-items-center gap-0 rounded-button border-0 px-1 py-1.5 transition-colors ${show === value ? "bg-[rgb(217_181_111/18%)] shadow-[inset_0_0_0_1px_rgb(217_181_111/55%)]" : "bg-transparent"}`}>
      <strong className={`font-noto text-[1.0625rem] leading-tight ${color}`}>{count}</strong>
      <span className="truncate text-[0.6875rem] leading-tight text-muted">{label}</span>
    </button>
  );
  return (
    <div ref={filterBox} className="relative z-30 mx-auto mb-3 grid w-full max-w-[560px] gap-2">
      <div className="flex items-stretch gap-2">
        <div className="paper-card flex flex-1 gap-1 p-1.5" role="group" aria-label="Ցույց տալ քարտեզում">
          {/* Մուտք չգործածը տեսնում է միայն ընդհանուր թիվը. մեկ «ընտրված» կոճակը իմաստ չունի։ */}
          {signedIn ? segment("all", filtered.length, "բոլորը", "text-gold-bright") : (
            <div className="grid min-w-0 flex-1 place-items-center gap-0 px-1 py-1.5">
              <strong className="font-noto text-[1.0625rem] leading-tight text-gold-bright">{filtered.length}</strong>
              <span className="truncate text-[0.6875rem] leading-tight text-muted">սրբավայր քարտեզում</span>
            </div>
          )}
          {/* «Եղել եմ» is a signed-in reader's own: guests see only the total. */}
          {signedIn ? segment("visited", been, "եղել եմ", "text-[#3f8f5a]") : null}
          {signedIn ? segment("unvisited", filtered.length - been, "դեռ չեմ եղել", "text-[#b8483e]") : null}
        </div>
        <button type="button" aria-expanded={filtersOpen} aria-label="Ֆիլտր" onClick={() => setFiltersOpen(!filtersOpen)}
          className={`paper-card relative grid w-14 shrink-0 cursor-pointer place-items-center text-gold-bright ${filtersOpen ? "shadow-[inset_0_0_0_1px_rgb(217_181_111/55%)]" : ""}`}>
          <SlidersHorizontal aria-hidden="true" size={19} />
          {filterCount ? <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-gold-bright text-[0.6875rem] font-bold text-[#2a1708]">{filterCount}</span> : null}
        </button>
      </div>
      {/* Opens over the map (the page doesn't move), fading and sliding in and out. */}
      <div className="places-filters absolute rounded-card top-full right-0 left-0 mt-2 grid gap-3 p-3.5" data-open={filtersOpen} aria-hidden={!filtersOpen} inert={!filtersOpen}>
          <div className="grid gap-2">
            <span className="text-[0.75rem] font-semibold text-faint">Մարզ</span>
            <div className="flex flex-wrap gap-1.5">{allProvinces.map((name) => chip(provinces.has(name), name, () => toggleIn(provinces, name, setProvinces)))}</div>
          </div>
          {allKinds.length > 1 ? (
            <div className="grid gap-2">
              <span className="text-[0.75rem] font-semibold text-faint">Տեսակ</span>
              <div className="flex flex-wrap gap-1.5">{allKinds.map((kind) => chip(kinds.has(kind), PLACE_KINDS[kind], () => toggleIn(kinds, kind, setKinds)))}</div>
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2 text-[0.7812rem] text-muted">
            <span>Ցույց է տրված՝ {shownCount} / {total}</span>
            {filterCount ? <button type="button" className="cursor-pointer border-0 bg-transparent text-[0.7812rem] font-semibold text-gold-bright underline" onClick={() => { setProvinces(new Set()); setKinds(new Set()); }}>Մաքրել</button> : <span />}
            <button type="button" className="inline-flex min-h-8 cursor-pointer items-center rounded-full border-0 bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] px-3.5 text-[0.7812rem] font-bold text-[#2a1708]" onClick={() => setFiltersOpen(false)}>Պատրաստ է</button>
          </div>
        </div>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. /places էջի քարտեզի վերևի գոտին՝ «բոլորը / եղել եմ / դեռ չեմ եղել» և ֆիլտրի կոճակը,
// որը բացում է մարզերի և տեսակների ընտրությունը (դրսում հպելիս փակվում է)։ Կանչում է app/routes/places.tsx-ը։
