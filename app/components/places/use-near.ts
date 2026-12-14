import { useEffect, useRef, useState } from "react";

import type { NearView } from "../places-map";
import { findMyPosition, locationPermission, type LocationFailure } from "../../utils/my-location";

/** «Իմ մոտակայքում» survives a visit to a place's page and back, for half an hour. */
const NEAR_KEY = "library-places-near";
const NEAR_FOR_MS = 30 * 60_000;
// locating.retry՝ նախորդ սխալը (օգնության տուփը մնում է տեսանելի, կոճակը պտտվում է)։
export type NearState = { status: "off" } | { status: "locating"; retry?: LocationFailure } | { status: "failed"; failure: LocationFailure; repeated: boolean } | { status: "on"; view: NearView };
/** Կրկնակի փորձի նվազագույն տևողությունը. առանց դրա մերժումը գալիս է միլիվայրկյաններում, ու թվում է՝ կոճակը չաշխատեց։ */
const RETRY_MIN_MS = 700;

function savedNear(): NearView | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(NEAR_KEY) ?? "null") as (NearView & { at: number }) | null;
    return saved && Date.now() - saved.at < NEAR_FOR_MS ? { latitude: saved.latitude, longitude: saved.longitude, radiusKm: saved.radiusKm } : null;
  } catch { return null; }
}
function saveNear(view: NearView | null) {
  try { if (view) sessionStorage.setItem(NEAR_KEY, JSON.stringify({ ...view, at: Date.now() })); else sessionStorage.removeItem(NEAR_KEY); } catch { /* private mode */ }
}

/** «Իմ մոտակայքում»: asked only on the button; the position never leaves the phone. */
export function useNear() {
  const [near, setNear] = useState<NearState>({ status: "off" });
  useEffect(() => { const view = savedNear(); if (view) setNear({ status: "on", view }); }, []);
  const nearView = near.status === "on" ? near.view : null;
  const lastFailure = useRef<LocationFailure | null>(null);
  const locate = async (radiusKm = 30) => {
    const previous = lastFailure.current;
    lastFailure.current = null; // նախորդ սխալը մաքրվում է ամեն փորձից առաջ
    setNear({ status: "locating", retry: previous ?? undefined });
    const started = Date.now();
    // Թույլտվության վիճակը՝ կանչից առաջ։ «denied»-ի դեպքում էլ ենք կանչում (iPhone-ում այս ստուգումը
    // երբեմն սխալ «արգելված» է ասում, ու հարցումն ընդհանրապես չէր բացվի). մերժումը ոչ մի տեղ չի պահվում։
    const permission = await locationPermission();
    try {
      const position = await findMyPosition();
      const view = { ...position, radiusKm };
      saveNear(view);
      setNear({ status: "on", view });
    } catch (reason) {
      let failure = (typeof reason === "string" ? reason : "unavailable") as LocationFailure;
      // Բրաուզերը կայքին թույլ է տվել, բայց դիրքը մերժվեց՝ արգելված է հեռախոսի մակարդակում (GPS/համակարգ)։
      if (failure === "denied" && permission === "granted") failure = "unavailable";
      if (previous) await new Promise((done) => window.setTimeout(done, Math.max(0, RETRY_MIN_MS - (Date.now() - started))));
      lastFailure.current = failure;
      setNear({ status: "failed", failure, repeated: previous === failure });
    }
  };
  const setRadius = (radiusKm: number) => { if (!nearView) return; const view = { ...nearView, radiusKm }; saveNear(view); setNear({ status: "on", view }); };
  const stopNear = () => { saveNear(null); lastFailure.current = null; setNear({ status: "off" }); };
  return { near, nearView, locate, setRadius, stopNear };
}

// Ինչ է անում այս ֆայլը. «Իմ մոտակայքում»-ի վիճակը /places էջում. տեղորոշում, շառավիղ, անջատում, և
// կես ժամ պահում է sessionStorage-ում (դիրքը սարքից դուրս չի գնում)։ Կանչում է app/routes/places.tsx-ը։
