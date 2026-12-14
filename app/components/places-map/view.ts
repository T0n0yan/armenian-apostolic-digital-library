import { circleRing, type PlaceKind } from "../../utils/places";

export type MapPlace = {
  id: string; name: string; kind: PlaceKind; latitude: number; longitude: number; region: string;
  summary: string; icon: string | null; cover: string | null; verified: boolean;
};

/** Which places the big map shows: all, those marked «Եղել եմ», or the rest. */
export type PlacesShown = "all" | "visited" | "unvisited";

export type SavedView = { lng: number; lat: number; zoom: number; selected: string | null };
const VIEW_KEY = "library-places-view";

/** Where the reader left the big map (this tab only), so coming back from a place doesn't start over. */
export function savedView(): SavedView | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(VIEW_KEY) ?? "null") as SavedView | null;
    return value && Number.isFinite(value.lng) && Number.isFinite(value.lat) && Number.isFinite(value.zoom) ? value : null;
  } catch {
    return null;
  }
}

export function saveView(view: SavedView) {
  try { sessionStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch { /* Private mode: the map just starts over. */ }
}

/** «Իմ մոտակայքում»: the reader's position and the radius around it, in kilometres. */
export type NearView = { latitude: number; longitude: number; radiusKm: number };

export function nearData(near: NearView | null | undefined) {
  if (!near) return { type: "FeatureCollection" as const, features: [] };
  return {
    type: "FeatureCollection" as const,
    features: [
      { type: "Feature" as const, properties: { part: "area" }, geometry: { type: "Polygon" as const, coordinates: [circleRing(near, near.radiusKm)] } },
      { type: "Feature" as const, properties: { part: "me" }, geometry: { type: "Point" as const, coordinates: [near.longitude, near.latitude] } },
    ],
  };
}

// Ինչ է անում այս ֆայլը. սրբավայրերի քարտեզի տիպերը, ընթերցողի թողած դիրքը (sessionStorage) և «Իմ մոտակայքում»-ի օղակը։
// Կանչում են places-map.tsx-ը և places-map/ թղթապանակի մյուս ֆայլերը։
