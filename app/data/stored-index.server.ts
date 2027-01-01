import { env } from "cloudflare:workers";

import { contentVersion } from "./content-version.server";
import { remember } from "./memory-cache.server";

/**
 * Հեռախոսի որոնման ֆայլերը (վերնագրեր, տեքստեր). հասցեն ունի բովանդակության տարբերակը (?v=), ուստի
 * բրաուզերն ու edge-ը ամեն տարբերակը պահում են ընդմիշտ։ R2-ում պահվում է մեկ պատրաստի պատճեն։
 * `form`՝ ֆայլի ձևի համարը. ձևը փոխելիս բարձրացնել, որ R2-ի հին պատճենը չտրվի։
 */
export async function storedIndex(request: Request, { path, key, form, build }: { path: string; key: string; form: number; build: (version: string) => Promise<unknown> }) {
  const version = await contentVersion(env.DB);
  // Հին տարբերակ են ուզում. տալիս ենք նորը, բայց հին հասցեի տակ չենք պահում։
  if (new URL(request.url).searchParams.get("v") !== version) {
    return new Response(null, { status: 302, headers: { Location: `${path}?v=${encodeURIComponent(version)}`, "Cache-Control": "no-store" } });
  }
  const headers = { "Cache-Control": "public, max-age=31536000, immutable", "X-Offline-Public": "1", "Content-Type": "application/json; charset=utf-8" };
  const slot = `${version}:${form}`;
  // R2-ը ընդհանուր է բոլոր worker-ների համար. եթե չի պատասխանում, կարդում ենք D1-ից։
  const stored = await env.MEDIA.get(key).catch(() => null);
  if (stored?.customMetadata?.version === slot) return new Response(stored.body, { headers });
  if (stored) await stored.body.cancel();
  const body = JSON.stringify(await remember(env.DB, `${key}:${version}`, 60_000, () => build(version)));
  await env.MEDIA.put(key, body, { customMetadata: { version: slot }, httpMetadata: { contentType: headers["Content-Type"], cacheControl: "no-cache" } }).catch(() => undefined);
  return new Response(body, { headers });
}

// Ինչ է անում այս ֆայլը. տալիս է հեռախոսի որոնման պատրաստի JSON-ը՝ R2-ից կամ նոր կազմելով. կանչում են routes/search-index.ts-ը և routes/search-texts.ts-ը։
