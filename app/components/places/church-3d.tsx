import { Box, X } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation } from "react-router";

import { placeModel } from "../../data/place-models";

/** Դիտիչը ծանր է. բեռնվում է միայն սեղմելուց հետո։ */
const Stage = lazy(() => import("../../church3d/guide-stage").then((module) => ({ default: module.GuideStage })));
const nothing = () => {};
const noParts: [] = [];
/** Հղման վերջը, որով սրբավայրի էջը բացվում է արդեն միացված մոդելով։ */
const HASH = "3d";
export const place3dLink = (placeId: string) => `/places/${placeId}#${HASH}`;

/** «3D մոդել» նշանը եկեղեցու անվան կողքին։ */
export function Church3dTag() {
  return <span className="inline-flex shrink-0 items-center gap-1 rounded-chip border border-[rgb(217_181_111/45%)] bg-[rgb(217_181_111/14%)] px-1.5 py-0.5 text-[0.6875rem] font-semibold text-gold-bright"><Box aria-hidden="true" size={11} strokeWidth={2.2} /> 3D մոդել</span>;
}

/** Մոդելի նկարը՝ կտրված հղման քարտից (public/og/churches)։ */
export function Church3dPicture({ church, className = "" }: { church: string; className?: string }) {
  return <span aria-hidden="true" className={`block ${className}`} style={{ backgroundImage: `url(/og/churches/${church}-day.jpg)`, backgroundSize: "226% auto", backgroundPosition: "89% 40%" }} />;
}

/** Սրբավայրի էջի բլոկը. «Տեսնել 3D-ով» սեղմելիս մոդելը բացվում է հենց այստեղ։ */
export function Church3dBlock({ placeId }: { placeId: string }) {
  const church = placeModel(placeId);
  const { hash, key } = useLocation();
  const [open, setOpen] = useState(false);
  // Քարտեզի քարտից եկողի համար մոդելը միանգամից բացվում է
  useEffect(() => { if (hash === `#${HASH}`) setOpen(true); }, [hash, key]);
  if (!church) return null;
  return (
    <section id={HASH} aria-label="3D մոդել" className="scroll-mt-20">
      {open ? (
        <div className="paper-card relative overflow-hidden has-[.church3d-full]:z-[90] has-[.church3d-full]:overflow-visible">
          <div className="flex items-center justify-between gap-3 py-1.5 pr-1.5 pl-3">
            <Church3dTag />
            <button type="button" className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-control border-0 bg-transparent px-2.5 text-[0.8125rem] font-semibold text-gold-bright" onClick={() => setOpen(false)}><X aria-hidden="true" size={16} /> Փակել</button>
          </div>
          <div className="relative h-[clamp(340px,62svh,560px)]">
            <Suspense fallback={null}><Stage church={church} inside={false} parts={noParts} part={null} onPick={nothing} onWhole={nothing} /></Suspense>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="paper-card flex w-full cursor-pointer items-center gap-4 p-2 pr-4 text-left text-inherit">
          <Church3dPicture church={church} className="size-[104px] shrink-0 rounded-[14px]" />
          <span className="grid min-w-0 flex-1 justify-items-start gap-1.5">
            <Church3dTag />
            <strong className="font-noto text-[1.0625rem] font-semibold text-ink">Տեսնել 3D-ով</strong>
            <span className="text-[0.8125rem] leading-snug text-muted">Պտտել և մոտեցնել եկեղեցին</span>
          </span>
        </button>
      )}
    </section>
  );
}

// Ինչ է անում այս ֆայլը. եկեղեցու «3D մոդել» նշանը, նկարը և տեղում բացվող դիտիչը. կանչում են /places-ի քարտը, ցանկը և սրբավայրի էջը (place.tsx)։
