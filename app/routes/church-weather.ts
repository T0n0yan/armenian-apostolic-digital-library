import { waitUntil } from "cloudflare:workers";

import { churchWeather } from "../data/church-weather.server";

/** Եկեղեցիների եղանակը 3D պատուհանի համար։ Բոլորի համար նույնն է, ընթերցողի տվյալ չի պետք։ */
export async function loader() {
  return Response.json(await churchWeather(waitUntil), { headers: { "cache-control": "public, max-age=600" } });
}

// Ինչ է անում այս ֆայլը. /api/church-weather հասցեն. կանչում է app/church3d/sky/weather.ts-ը։
