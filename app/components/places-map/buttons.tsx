import { Box, Check, ChevronRight, MapPin, Navigation, Pencil, X } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { directionLinks, PLACE_KINDS, placeThumbUrl } from "../../utils/places";
import { useSignedIn } from "../../utils/use-signed-in";
import { placeLink } from "../../utils/place-share";
import { placeModel } from "../../data/place-models";
import { Church3dPicture, Church3dTag, place3dLink } from "../places/church-3d";
import { ShareButton } from "../share-button";
import { SignInSheet } from "../sign-in-sheet";
import type { MapPlace } from "./view";

/** The card that slides up over the map when a church is tapped. */
export function PlaceCard({ place, onClose, visited, onToggleVisit, closing }: { place: MapPlace; onClose: () => void; visited: boolean; onToggleVisit: () => void; closing: boolean }) {
  const picture = place.cover ? placeThumbUrl(place.cover, 320) : place.icon ? placeThumbUrl(place.icon, 320) : null;
  const church = placeModel(place.id);
  return (
    <div className={`place-card${closing ? " place-card-closing" : ""}`} role="dialog" aria-label={place.name}>
      <button className="place-card-close" type="button" onClick={onClose} aria-label="Փակել"><X aria-hidden="true" size={16} /></button>
      <div className="flex gap-3">
        <span className={`grid size-[60px] shrink-0 place-items-center overflow-hidden rounded-button ${place.cover ? "" : "bg-[#efe3c8]"}`}>
          {picture ? <img className={place.cover ? "size-full object-cover" : "size-[54px] object-contain"} src={picture} alt="" /> : church ? <Church3dPicture church={church} className="size-full" /> : <MapPin aria-hidden="true" size={22} className="text-[#a06d22]" />}
        </span>
        <div className="grid min-w-0 content-start gap-0.5 pr-7">
          <strong className="truncate font-noto text-[0.9375rem] leading-snug text-ink">{place.name}</strong>
          <span className="line-clamp-2 text-[0.7188rem] leading-snug text-muted">{PLACE_KINDS[place.kind]}{place.region ? ` · ${place.region}` : ""}{place.verified ? "" : " · ⚑ Ճշտել"}</span>
          {church ? <span className="mt-0.5"><Church3dTag /></span> : null}
          {place.summary ? <p className="m-0 mt-0.5 line-clamp-1 text-[0.7812rem] leading-snug text-muted">{place.summary}</p> : null}
        </div>
      </div>
      <VisitButton visited={visited} onToggle={onToggleVisit} />
      {place.verified ? null : <FillPlaceButton placeId={place.id} className="mt-2" />}
      {/* Նեղ էկրանում 4 կոճակը մեկ տողում չէին տեղավորվում (կիսվելը դուրս էր գալիս). «Մանրամասն»-ը առանձին տողում է։ */}
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <Link className={`${church ? "" : "col-span-2 "}inline-flex min-h-9 items-center justify-center gap-1 rounded-control bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] px-3 text-[0.8125rem] font-bold text-[#2a1708] no-underline`} to={`/places/${place.id}`}>
          Մանրամասն <ChevronRight aria-hidden="true" size={15} />
        </Link>
        {church ? (
          <Link className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-control border border-[rgb(217_181_111/55%)] bg-[rgb(217_181_111/14%)] px-3 text-[0.8125rem] font-bold text-gold-bright no-underline" to={place3dLink(place.id)}>
            <Box aria-hidden="true" size={15} /> Տեսնել 3D-ով
          </Link>
        ) : null}
      </div>
      <div className="mt-1.5 grid grid-cols-[1fr_1fr_auto] items-center gap-1.5">
        {directionLinks(place.latitude, place.longitude).map((link) => (
          <a key={link.href} className="inline-flex min-h-9 min-w-0 items-center justify-center gap-1 rounded-control border border-edge bg-subtle px-2.5 text-[0.7812rem] font-semibold text-gold-bright no-underline" href={link.href} target="_blank" rel="noreferrer" aria-label={`Ճանապարհ՝ ${link.label}`}>
            <Navigation aria-hidden="true" size={13} /> {link.label.replace(" Maps", "")}
          </a>
        ))}
        <ShareButton exact pageUrl={() => placeLink(place)} className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-control border border-edge bg-subtle px-2.5 text-gold-bright" />
      </div>
    </div>
  );
}

/** «Լրացնել տվյալները»՝ քարտեզում արդեն եղած տեղի համար (նոր տեղ ավելացնելու փոխարեն)։ */
export function FillPlaceButton({ placeId, className = "" }: { placeId: string; className?: string }) {
  const signedIn = useSignedIn();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  return (
    <>
      <button type="button" onClick={() => (signedIn ? navigate(`/places/new?place=${encodeURIComponent(placeId)}`) : setAsking(true))}
        className={`inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-control border border-dashed border-[rgb(217_181_111/50%)] bg-transparent text-[0.7812rem] font-semibold text-gold-bright ${className}`}>
        <Pencil aria-hidden="true" size={14} /> Գիտե՞ք այս վայրը. լրացրեք տվյալները
      </button>
      <SignInSheet open={asking} onClose={() => setAsking(false)} reason="լրացնեք այս սրբավայրի տվյալները" />
    </>
  );
}

/** «Եղել եմ»: green when the reader has been there, an invitation in red when not yet. */
export function VisitButton({ visited, onToggle }: { visited: boolean; onToggle: () => void }) {
  const signedIn = useSignedIn();
  const [asking, setAsking] = useState(false);
  // Չգրանցվածը նշել չի կարող. սեղմելիս բացվում է մուտքի պատուհանը։
  if (!signedIn) {
    return (
      <>
        <button type="button" onClick={() => setAsking(true)} className="mt-2.5 inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control border border-edge bg-subtle text-[0.8125rem] font-semibold text-muted">
          <span className="grid size-[18px] place-items-center rounded-full border-[1.5px] border-current" /> Նշել, որ եղել եմ
        </button>
        <SignInSheet open={asking} onClose={() => setAsking(false)} reason="նշեք այն սրբավայրերը, որտեղ եղել եք" />
      </>
    );
  }
  // A quiet checkbox: an empty ring until the reader marks it, then a green tick.
  return (
    <button type="button" onClick={onToggle} aria-pressed={visited}
      className={`mt-2.5 inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-control border text-[0.8125rem] font-semibold transition-colors ${visited ? "border-[rgb(63_143_90/45%)] bg-[rgb(63_143_90/12%)] text-[#3f8f5a]" : "border-edge bg-subtle text-muted"}`}>
      <span className={`grid size-[18px] place-items-center rounded-full border-[1.5px] ${visited ? "border-[#3f8f5a] bg-[#3f8f5a] text-white" : "border-current"}`}>{visited ? <Check aria-hidden="true" size={12} strokeWidth={3} /> : null}</span>
      {visited ? "Եղել եմ այստեղ" : "Նշել, որ եղել եմ"}
    </button>
  );
}

// Ինչ է անում այս ֆայլը. քարտեզի վրա բացվող սրբավայրի քարտը, «Եղել եմ» և «Լրացնել տվյալները» կոճակները։
// Կանչում են places-map.tsx-ը և place.tsx էջը (places-map.tsx-ի միջով)։
