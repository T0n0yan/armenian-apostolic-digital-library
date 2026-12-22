import { LoaderCircle, LocateFixed, X } from "lucide-react";
import { Link } from "react-router";

import type { MapPlace, NearView } from "../places-map";
import { LocationHelp } from "../location-help";
import { formatDistance, NEARBY_RADII, PLACE_KINDS } from "../../utils/places";
import { PlaceThumb } from "./province-list";
import type { useNear } from "./use-near";

/** One place in the «Իմ մոտակայքում» list: its picture, name and how far it is. */
function NearbyRow({ place, km }: { place: MapPlace; km: number }) {
  return (
    <li>
      <Link className="paper-card flex items-center gap-3 px-3 py-2.5 text-inherit no-underline" to={`/places/${place.id}`}>
        <PlaceThumb place={place} />
        <span className="grid min-w-0 flex-1 gap-0.5">
          <strong className="truncate font-noto text-[0.875rem] text-ink">{place.name}</strong>
          <span className="truncate text-[0.75rem] text-muted">{PLACE_KINDS[place.kind]}{place.region ? ` · ${place.region}` : ""}</span>
        </span>
        <span className="shrink-0 rounded-full border border-[rgb(217_181_111/35%)] bg-[rgb(217_181_111/10%)] px-2.5 py-1 text-[0.75rem] font-semibold text-gold-bright tabular-nums">{formatDistance(km)}</span>
      </Link>
    </li>
  );
}

type NearControlsProps = ReturnType<typeof useNear> & { guard: (reason: string, action: () => void) => void };

/** The «Իմ մոտակայքում» button, or the radius bar once on, and the help box when locating failed. */
export function NearControls({ near, locate, setRadius, stopNear, guard }: NearControlsProps) {
  return (
    <div className="mx-auto mb-3 grid w-full max-w-[560px] gap-2">
      {near.status === "on" ? (
        <div className="paper-card flex items-center gap-1.5 p-1.5" role="group" aria-label="Իմ մոտակայքում">
          <span className="grid size-9 shrink-0 place-items-center text-[#2f7fd8]"><LocateFixed aria-hidden="true" size={18} /></span>
          {NEARBY_RADII.map((radius) => (
            <button key={radius} type="button" aria-pressed={near.view.radiusKm === radius} onClick={() => setRadius(radius)}
              className={`min-h-9 flex-1 cursor-pointer rounded-button border-0 px-2 text-[0.8125rem] font-semibold transition-colors ${near.view.radiusKm === radius ? "bg-[rgb(217_181_111/18%)] text-gold-bright shadow-[inset_0_0_0_1px_rgb(217_181_111/55%)]" : "bg-transparent text-muted"}`}>
              {radius} կմ
            </button>
          ))}
          <button type="button" onClick={stopNear} aria-label="Անջատել «Իմ մոտակայքում»-ը" className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink"><X aria-hidden="true" size={17} /></button>
        </div>
      ) : (
        <button type="button" disabled={near.status === "locating"} onClick={() => guard("գտնեք Ձեզ մոտ գտնվող սրբավայրերը", () => void locate())}
          className="paper-card flex min-h-12 cursor-pointer items-center justify-center gap-2 px-4 text-[0.875rem] font-semibold text-gold-bright disabled:cursor-wait">
          {near.status === "locating" ? <LoaderCircle className="animate-search-spin" aria-hidden="true" size={18} /> : <LocateFixed aria-hidden="true" size={18} />}
          {near.status === "locating" ? "Որոշում եմ ձեր տեղը…" : "Իմ մոտակայքում"}
        </button>
      )}
      {near.status === "failed" || (near.status === "locating" && near.retry) ? (
        <LocationHelp
          failure={near.status === "failed" ? near.failure : near.retry!}
          lead={(near.status === "failed" ? near.failure : near.retry) === "denied" ? "Դրա համար «Իմ մոտակայքում»-ը չի աշխատում։" : undefined}
          retrying={near.status === "locating"}
          repeated={near.status === "failed" && near.repeated}
          onRetry={() => void locate()} onClose={stopNear}
        />
      ) : near.status === "on" ? (
        <p className="m-0 text-center text-[0.75rem] text-faint">Ձեր տեղը մնում է միայն ձեր սարքում։</p>
      ) : null}
    </div>
  );
}

type NearbyListProps = { nearView: NearView; nearby: Array<{ place: MapPlace; km: number }>; shown: MapPlace[]; setRadius: (radiusKm: number) => void };

/** Nearest first, with the distance; the visited filter of the bar applies too. */
export function NearbyList({ nearView, nearby, shown, setRadius }: NearbyListProps) {
  const widest = NEARBY_RADII[NEARBY_RADII.length - 1];
  return (
    <section className="mt-5 grid gap-2" aria-labelledby="nearby-title">
      <h2 className="m-0 px-1 text-[0.8125rem] font-semibold text-muted" id="nearby-title">Ձեր շուրջ {nearView.radiusKm} կմ-ում՝ {shown.length} սրբավայր</h2>
      {shown.length ? (
        <ul className="m-0 grid list-none gap-2 p-0 min-[700px]:grid-cols-2">
          {nearby.filter(({ place }) => shown.includes(place)).map(({ place, km }) => <NearbyRow key={place.id} place={place} km={km} />)}
        </ul>
      ) : (
        <p className="m-0 rounded-button bg-subtle px-4 py-5 text-center text-[0.8125rem] text-muted">
          Այս շառավղում սրբավայր դեռ չկա։
          {nearView.radiusKm < widest ? <> <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-[0.8125rem] font-semibold text-gold-bright underline" onClick={() => setRadius(widest)}>Ցույց տալ {widest} կմ-ում</button></> : null}
        </p>
      )}
    </section>
  );
}

// Ինչ է անում այս ֆայլը. /places էջի «Իմ մոտակայքում» մասերը՝ կոճակը կամ շառավղի գոտին, օգնության տուփը
// սխալի դեպքում, և մոտակա սրբավայրերի ցանկը հեռավորությամբ։ Կանչում է app/routes/places.tsx-ը։
