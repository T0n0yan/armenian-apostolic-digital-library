import { mapCardPath, needsMapCard } from "../utils/place-share";
import type { OgCard } from "./og-cards.server";
import { listPublicPlaceSummaries } from "./places.server";

/** Քարտեզով քարտի տեսքի համարը. դիզայնը փոխելիս մեծացնել, որ բոլորը նորից նկարվեն։ */
const LAYOUT = 1;
export type PlaceSpot = { id: string; latitude: number; longitude: number };

/** Լուսանկար չունեցող սրբավայրերի քարտերը (ցերեկ և գիշեր) և բոլոր սրբավայրերի տեղերը՝ քարտեզի կետերի համար։ */
export async function listPlaceCards(database: D1Database) {
  const places = await listPublicPlaceSummaries(database);
  const cards: OgCard[] = places.filter((place) => needsMapCard(place, place.cover)).flatMap((place) => (["day", "night"] as const).map((time) => ({
    path: mapCardPath(place.id, time), section: "places", label: place.name, text: place.region,
    // Նորից նկարվում է միայն երբ փոխվում է այն, ինչ քարտի վրա երևում է
    version: [LAYOUT, place.name, place.region, place.latitude, place.longitude].join("|"),
    spot: { id: place.id, latitude: place.latitude, longitude: place.longitude, night: time === "night" },
  })));
  return { cards, next: null, spots: places.map(({ id, latitude, longitude }): PlaceSpot => ({ id, latitude, longitude })) };
}

/** Փոխվե՞լ է որևէ սրբավայր. կարճ նշան, որ նկարող գործը իզուր չաշխատի։ */
export async function placeCardsMark(database: D1Database) {
  const row = await database.prepare("SELECT COUNT(*) AS count, MAX(updated_at) AS changed FROM places WHERE published = 1").first<{ count: number; changed: string | null }>();
  return [LAYOUT, row?.count, row?.changed].join(":");
}

// Ինչ է անում այս ֆայլը. տալիս է սրբավայրերի քարտեզով քարտերի ցանկը. կանչում է routes/og-cards-list.ts-ը, նկարում՝ scripts/og-cards.ts-ը։
