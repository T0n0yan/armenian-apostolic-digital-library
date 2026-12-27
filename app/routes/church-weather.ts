import { waitUntil } from "cloudflare:workers";

import { WEATHER_ON } from "../church3d/sky/weather";
import { churchWeather } from "../data/church-weather.server";

/** Եկեղեցիների եղանակը 3D պատուհանի համար։ Բոլորի համար նույնն է, ընթերցողի տվյալ չի պետք։ */
export async function loader() {
  if (!WEATHER_ON) return new Response(null, { status: 404 });
  return Response.json(await churchWeather(waitUntil), { headers: { "cache-control": "public, max-age=600" } });
}

// Ինչ է անում այս ֆայլը. /api/church-weather հասցեն. կանչում է app/church3d/sky/weather.ts-ը։
