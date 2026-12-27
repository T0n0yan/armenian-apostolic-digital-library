import { env } from "cloudflare:workers";

import type { Route } from "./+types/patarag-media";

type Bindings = { MEDIA: R2Bucket };

/** Պատարագամատույցի խմբագրիչով վերբեռնված նկարը R2-ից (/patarag-media/<անուն>)։ Անունը եզակի է, ուստի երկար է պահվում։ */
export async function loader({ params }: Route.LoaderArgs) {
  const { MEDIA } = env as unknown as Bindings;
  if (!/^[a-z0-9.-]{1,100}$/u.test(params.file)) return new Response(null, { status: 404 });
  const object = await MEDIA.get(`patarag/${params.file}`);
  if (!object) return new Response(null, { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  return new Response(object.body, { headers });
}
