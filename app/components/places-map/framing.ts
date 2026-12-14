import { useEffect, useRef, type RefObject } from "react";

import { circleRing } from "../../utils/places";
import { nearData, type MapPlace, type NearView } from "./view";

type MapInstance = import("maplibre-gl").Map;

/** Ֆիլտրով ընտրված մարզը և «Իմ մոտակայքում»-ի օղակը՝ քարտեզի շրջանակում։ Hook-երի հերթականությունը՝ նույնը, ինչ PlacesMap-ում էր։ */
export function useMapFraming({ mapRef, places, only, fitKey, near, ready }: {
  mapRef: RefObject<MapInstance | null>; places: MapPlace[]; only?: Set<string>; fitKey: string; near?: NearView | null; ready: boolean;
}) {

  // A province picked in the filters: the map frames its places (not on the first draw, which keeps
  // where the reader left it).
  const firstFit = useRef(true);
  useEffect(() => {
    if (firstFit.current) { firstFit.current = false; return; }
    const map = mapRef.current;
    const shown = places.filter((place) => !only || only.has(place.id));
    if (!map || !fitKey || !shown.length) return;
    const lngs = shown.map((place) => place.longitude);
    const lats = shown.map((place) => place.latitude);
    map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 50, maxZoom: 13, duration: 700 });
  }, [fitKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // «Իմ մոտակայքում» on: the ring and the dot are drawn and the map frames the ring; off: they go.
  const nearKey = near ? `${near.latitude},${near.longitude},${near.radiusKm}` : "";
  useEffect(() => {
    const map = mapRef.current;
    const source = map?.getSource("near") as import("maplibre-gl").GeoJSONSource | undefined;
    if (!map || !source) return;
    source.setData(nearData(near));
    if (!near) return;
    const ring = circleRing(near, near.radiusKm);
    const lngs = ring.map(([lng]) => lng);
    const lats = ring.map(([, lat]) => lat);
    map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 24, duration: 800 });
  }, [nearKey, ready]); // eslint-disable-line react-hooks/exhaustive-deps
}

// Ինչ է անում այս ֆայլը. մարզի ֆիլտրից կամ «Իմ մոտակայքում»-ից հետո քարտեզը տեղափոխում է ընտրված տեղերի վրա։
// Կանչում է places-map.tsx-ը։
