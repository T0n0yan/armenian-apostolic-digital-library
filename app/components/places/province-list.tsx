import { MapPin } from "lucide-react";
import { Link } from "react-router";

import type { MapPlace } from "../places-map";
import { Church3dPicture, Church3dTag } from "./church-3d";
import { placeModel } from "../../data/place-models";
import { PLACE_KINDS, placeThumbUrl } from "../../utils/places";

export const YEREVAN = "Երևան";

// Մարզի կարճ անունը կոճակի համար (մեկ տող, բոլորը նույն բարձրությամբ). ամբողջականը՝ title-ում։
const SHORT_PROVINCE: Record<string, string> = {
  "Արագածոտնի մարզ": "Արագածոտն", "Արարատի մարզ": "Արարատ", "Արմավիրի մարզ": "Արմավիր",
  "Գեղարքունիքի մարզ": "Գեղարքունիք", "Լոռու մարզ": "Լոռի", "Կոտայքի մարզ": "Կոտայք",
  "Շիրակի մարզ": "Շիրակ", "Սյունիքի մարզ": "Սյունիք", "Վայոց ձորի մարզ": "Վայոց ձոր", "Տավուշի մարզ": "Տավուշ",
};
const shortProvince = (name: string) => SHORT_PROVINCE[name] ?? name;
export const OTHER = "Այլ";

/** Places by province (the region's first part): Yerevan first, the provinces alphabetically, the rest last. */
export function byProvince(places: MapPlace[]) {
  const groups = new Map<string, MapPlace[]>();
  for (const place of places) {
    const province = place.region.split(", ")[0] || OTHER;
    groups.set(province, [...(groups.get(province) ?? []), place]);
  }
  const rank = (name: string) => (name === YEREVAN ? 0 : name === OTHER ? 2 : 1);
  return [...groups.entries()].sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b, "hy"));
}

/** A place's small picture: its icon, else its cover, else a pin. */
export function PlaceThumb({ place }: { place: MapPlace }) {
  const church = placeModel(place.id);
  return (
    <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-control bg-[#efe3c8]">
      {place.icon ? <img className="size-10 object-contain" src={placeThumbUrl(place.icon)} alt="" loading="lazy" decoding="async" /> : place.cover ? <img className="size-full object-cover" src={placeThumbUrl(place.cover)} alt="" loading="lazy" decoding="async" /> : church ? <Church3dPicture church={church} className="size-full" /> : <MapPin aria-hidden="true" size={18} className="text-[#a06d22]" />}
    </span>
  );
}

/** One province's places, shown across the whole width under its row. */
export function ProvincePlaces({ items }: { items: MapPlace[] }) {
  return (
    <ul className="paper-card col-span-2 m-0 grid list-none gap-1.5 p-2 min-[560px]:grid-cols-2">
      {items.map((place) => (
        <li key={place.id}>
          <Link className="flex items-center gap-3 rounded-control p-2 text-inherit no-underline hover:bg-subtle" to={`/places/${place.id}`}>
            <PlaceThumb place={place} />
            <span className="grid min-w-0 flex-1 gap-0.5">
              <strong className="truncate font-noto text-[0.875rem] text-ink">{place.name}</strong>
              <span className="truncate text-[0.75rem] text-muted">{PLACE_KINDS[place.kind]}{place.region.includes(", ") ? ` · ${place.region.split(", ").slice(1).join(", ")}` : ""}</span>
            </span>
            {placeModel(place.id) ? <Church3dTag /> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

type ProvinceListProps = { places: MapPlace[]; open: string | null; setOpen: (update: (current: string | null) => string | null) => void };

/** The provinces two by two; the open one shows its places with pictures. */
export function ProvinceList({ places, open, setOpen }: ProvinceListProps) {
  // Rows of the province list: Yerevan and the rest («Այլ») alone, the provinces two by two.
  const rows: Array<Array<[string, MapPlace[]]>> = [];
  for (const group of byProvince(places)) {
    const last = rows.at(-1);
    const alone = group[0] === YEREVAN || group[0] === OTHER;
    if (!alone && last && last.length === 1 && last[0][0] !== YEREVAN && last[0][0] !== OTHER) last.push(group);
    else rows.push([group]);
  }
  return (
    // Մարզերը՝ երկու-երկու։ Ամեն մարզ մեկ բացվող քարտ է (<details>). բացվածը և իր զույգը գրավում են ամբողջ
    // լայնությունը, սրբավայրերը՝ բացվածի տակ։ Փակի մեջ հղումները կան HTML-ում (որոնիչների և առանց
    // JavaScript-ի ընթերցողի համար), նկարներով ցանկը գծվում է միայն բացելիս։
    <div className="mt-5 grid grid-cols-2 items-start gap-2">
      {rows.flatMap((row) => row.map(([province, items]) => (
        <details key={province} open={open === province}
          onToggle={(event) => { const isOpen = event.currentTarget.open; setOpen((current) => (isOpen ? province : current === province ? null : current)); }}
          className={row.length === 1 || row.some(([name]) => name === open) ? "col-span-2" : ""}>
          <summary title={province} className={`paper-card flex h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 text-left text-[0.875rem] font-semibold text-ink [&::-webkit-details-marker]:hidden ${open === province ? "ring-2 ring-[rgb(217_181_111/60%)]" : ""}`}>
            <span className="min-w-0 truncate">{shortProvince(province)}</span>
            <span className="flex shrink-0 items-center gap-1 text-[0.7812rem] font-normal text-muted tabular-nums">{items.length} <span className={`inline-block transition-transform ${open === province ? "rotate-90" : ""}`}>›</span></span>
          </summary>
          <div className="mt-2 grid">
            {open === province ? <ProvincePlaces items={items} /> : (
              <ul className="paper-card m-0 grid list-none gap-1 p-3 text-[0.875rem] min-[560px]:grid-cols-2">
                {items.map((place) => <li key={place.id}><a className="block rounded-control px-2 py-1.5 text-ink no-underline hover:bg-subtle" href={`/places/${place.id}`}>{place.name}</a></li>)}
              </ul>
            )}
          </div>
        </details>
      )))}
    </div>
  );
}

// Ինչ է անում այս ֆայլը. /places էջի մարզերի ցանկը՝ մարզերը երկու-երկու, բացվածի սրբավայրերը նկարներով,
// և սրբավայրի փոքր նկարը (PlaceThumb), որը օգտագործում է նաև «Իմ մոտակայքում» ցանկը։ Կանչում է app/routes/places.tsx-ը։
