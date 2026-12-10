import { env } from "cloudflare:workers";

import { rateKey, tooMany, withinRateLimit, type RateLimiter } from "../utils/rate-limit";

import type { Route } from "./+types/presence";
import { setPreciseRegion, touchPresence, validPlatform, visitorPlace, type CfPlace } from "../data/presence.server";
import { recordVisitorDay } from "../data/visitors.server";
import { detectBot } from "../utils/bots";
import { AM_REGIONS } from "../utils/visitor-geo";

/** { visitorId, platform, inTelegram } — a page is open on this device. */
export async function action({ request }: Route.ActionArgs) {
  if (!(await withinRateLimit((env as { WRITE_RATE_LIMIT?: RateLimiter }).WRITE_RATE_LIMIT, rateKey(request, "presence")))) return tooMany();
  if (request.method !== "POST" || new URL(request.url).origin !== request.headers.get("origin")) return new Response(null, { status: 403 });
  const body = (await request.json().catch(() => null)) as { visitorId?: unknown; platform?: unknown; inTelegram?: unknown; region?: unknown; daily?: unknown } | null;
  const visitorId = typeof body?.visitorId === "string" && /^[a-zA-Z0-9-]{8,64}$/u.test(body.visitorId) ? body.visitorId : null;
  if (!visitorId) return new Response(null, { status: 400 });
  // Ռոբոտները (JS աշխատեցնող Google և այլն) մարդ չեն. պատասխանը նույնն է, բայց ոչինչ չի գրվում։
  if (detectBot(request.headers.get("user-agent"))) return new Response(null, { status: 204 });
  // Ճշգրիտ մարզ՝ տեղորոշումից (utils/my-location.ts). միայն մարզի կոդը։
  if (body?.region !== undefined) {
    if (typeof body.region !== "string" || !Object.hasOwn(AM_REGIONS, body.region)) return new Response(null, { status: 400 });
    await setPreciseRegion(env.DB, { visitorId, platform: validPlatform(body.platform), region: body.region }).catch(() => null);
    return new Response(null, { status: 204 });
  }
  // Մոտավոր տեղը Cloudflare-ից (request.cf). IP-ն չի պահվում։
  const place = visitorPlace((request as Request & { cf?: CfPlace }).cf);
  await touchPresence(env.DB, { visitorId, platform: validPlatform(body?.platform), inTelegram: body?.inTelegram === true, place }).catch(() => null);
  // Իրական այցելու այսօր (root.tsx-ը ուղարկում է իրական գործողությունից հետո, օրը մեկ անգամ)։
  if (body?.daily === true) await recordVisitorDay(env.DB, visitorId).catch(() => null);
  return new Response(null, { status: 204 });
}
