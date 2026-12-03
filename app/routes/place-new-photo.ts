import { env } from "cloudflare:workers";

import type { Route } from "./+types/place-new-photo";
import { requireSameOriginUserRequest, requireTelegramUser } from "../auth/telegram-user.server";
import { sniffImageType } from "../utils/image-magic";
import { pendingFolder, PHOTO_BYTES, PHOTO_TYPES } from "../utils/place-web-form";
import { rateKey, withinRateLimit, type RateLimiter } from "../utils/rate-limit";

/**
 * «Ավելացնել սրբավայր». մեկ նկար՝ ընտրելուն պես (ֆայլը հենց հարցման մարմինն է, բրաուզերը ցույց է
 * տալիս առաջընթացը)։ Պահվում է ժամանակավոր թղթապանակում. ձևն ուղարկելիս տեղափոխվում է առաջարկի
 * տակ (`createWebPlace`), չուղարկվածները գիշերը ջնջվում են (`removeStalePendingPhotos`)։
 */
export async function action({ request }: Route.ActionArgs) {
  requireSameOriginUserRequest(request);
  const user = await requireTelegramUser(request);
  if (!(await withinRateLimit((env as unknown as { WRITE_RATE_LIMIT?: RateLimiter }).WRITE_RATE_LIMIT, rateKey(request, "place-photo")))) {
    return Response.json({ error: "Շատ նկարներ միանգամից։ Մի րոպե սպասեք և փորձեք նորից։" }, { status: 429 });
  }
  const tooBig = `Նկարը շատ մեծ է (առավելագույնը ${PHOTO_BYTES / 1_000_000} ՄԲ)։`;
  if (Number(request.headers.get("content-length")) > PHOTO_BYTES) return Response.json({ error: tooBig }, { status: 413 });
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.byteLength) return Response.json({ error: "Ֆայլը դատարկ է։" }, { status: 400 });
  if (bytes.byteLength > PHOTO_BYTES) return Response.json({ error: tooBig }, { status: 413 });
  // Իսկական տեսակը՝ առաջին բայթերով. ծպտված HTML/SVG/script չի պահվում (A-11)։
  const type = sniffImageType(bytes);
  if (!type) return Response.json({ error: "Սա JPG, PNG կամ WebP նկար չէ։" }, { status: 400 });
  const key = `${pendingFolder(user.id)}${crypto.randomUUID().replaceAll("-", "")}.${PHOTO_TYPES[type]}`;
  await (env as unknown as { MEDIA: R2Bucket }).MEDIA.put(key, bytes, { httpMetadata: { contentType: type } });
  return Response.json({ ok: true, key });
}
