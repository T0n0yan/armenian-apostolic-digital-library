import { env } from "cloudflare:workers";

import type { Route } from "./+types/admin-place-photo";
import { requirePermission, requireSameOrigin } from "../auth/admin.server";
import { getPlace, setPlacePictures, storePlaceFile } from "../data/places.server";
import { bumpCacheEpoch } from "../data/site-refresh.server";
import { sniffImageType } from "../utils/image-magic";
import { PLACE_PHOTO_MAX_BYTES } from "../utils/photo-upload";

type Bindings = { DB: D1Database; MEDIA: R2Bucket };

/**
 * Սրբավայրի մեկ նկար ադմինի էջից. ֆայլը հենց հարցման մարմինն է (բրաուզերը ցույց է տալիս
 * առաջընթացը)։ Նկարը ավելանում է ցուցակի վերջում. սխալի դեպքում պատասխանը բացատրում է պատճառը։
 */
export async function action({ request, params }: Route.ActionArgs) {
  await requirePermission(request, env.DB, "places");
  requireSameOrigin(request);
  const { DB, MEDIA } = env as unknown as Bindings;
  const size = Number(request.headers.get("content-length"));
  if (size > PLACE_PHOTO_MAX_BYTES) return Response.json({ error: "Նկարը շատ մեծ է (առավելագույնը 15 ՄԲ)։" }, { status: 413 });
  const buffer = await request.arrayBuffer();
  if (!buffer.byteLength) return Response.json({ error: "Ֆայլը դատարկ է։" }, { status: 400 });
  if (buffer.byteLength > PLACE_PHOTO_MAX_BYTES) return Response.json({ error: "Նկարը շատ մեծ է (առավելագույնը 15 ՄԲ)։" }, { status: 413 });
  // Իսկական տեսակը՝ առաջին բայթերով, ոչ թե հաճախորդի նշածով (A-11)։
  const type = sniffImageType(new Uint8Array(buffer));
  if (!type) return Response.json({ error: "Սա JPG, PNG կամ WebP նկար չէ։" }, { status: 400 });
  // Ցուցակը կարդում ենք պահելուց անմիջապես առաջ. բրաուզերը նկարները ուղարկում է մեկ առ մեկ։
  const place = await getPlace(DB, params.id);
  if (!place) return Response.json({ error: "Տեղը չի գտնվել։" }, { status: 404 });
  const key = await storePlaceFile(MEDIA, place.id, "photo", buffer, type);
  await setPlacePictures(DB, place.id, { photos: [...place.photos, key] });
  await bumpCacheEpoch(DB);
  return Response.json({ ok: true, key });
}
