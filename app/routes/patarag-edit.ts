import { env } from "cloudflare:workers";

import type { Route } from "./+types/patarag-edit";
import { requireOwner, requireSameOrigin } from "../auth/admin.server";
import {
  editorEnabled, getPataragVersion, listPataragVersions, pataragVersionChanges, repoPataragBook, savePataragBook, StaleVersionError, undoPataragVersion,
} from "../data/patarag-book.server";

type Bindings = { DB: D1Database; MEDIA: R2Bucket };

const MAX_IMAGE = 4_000_000;
const STALE = "Գիրքը այս ընթացքում փոխվել է (մեկ այլ պատուհանում կամ սարքում)։ Թարմացրեք էջը և կրկնեք։";

/** Պատմություն. վերջին 100 տարբերակը (միայն գլխավոր ադմին, միայն staging)։ */
export async function loader({ request }: Route.LoaderArgs) {
  if (!editorEnabled()) return new Response(null, { status: 404 });
  await requireOwner(request, env.DB);
  const changes = Number(new URL(request.url).searchParams.get("changes"));
  if (changes > 0) return Response.json({ changes: await pataragVersionChanges(env.DB, changes) });
  return Response.json({ versions: await listPataragVersions(env.DB) });
}

/** Պահպանել, վերադարձնել հին տարբերակը կամ վերբեռնել նկար (WebP, բրաուզերն արդեն փոքրացրել է)։ */
export async function action({ request }: Route.ActionArgs) {
  if (!editorEnabled()) return new Response(null, { status: 404 });
  const admin = await requireOwner(request, env.DB);
  requireSameOrigin(request);
  const { DB, MEDIA } = env as unknown as Bindings;

  if (new URL(request.url).searchParams.has("upload")) {
    const type = (request.headers.get("content-type") ?? "").split(";")[0].trim();
    const bytes = await request.arrayBuffer();
    if (type !== "image/webp" && type !== "image/jpeg") return Response.json({ error: "Նկարը պետք է լինի WebP կամ JPEG։" }, { status: 400 });
    if (!bytes.byteLength || bytes.byteLength > MAX_IMAGE) return Response.json({ error: "Նկարը դատարկ է կամ շատ մեծ (առավելագույնը 4 ՄԲ)։" }, { status: 413 });
    const name = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${type === "image/webp" ? "webp" : "jpg"}`;
    await MEDIA.put(`patarag/${name}`, bytes, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
    return Response.json({ src: `/patarag-media/${name}` });
  }

  const body = await request.json().catch(() => null) as { intent?: string; base?: number; note?: string; book?: unknown; id?: number } | null;
  if (!body || typeof body.base !== "number") return Response.json({ error: "Սխալ հարցում։" }, { status: 400 });
  try {
    if (body.intent === "save") {
      const saved = await savePataragBook(DB, body.book, body.base, String(body.note ?? ""), admin.email);
      return Response.json({ version: saved.id, landmarks: saved.book.landmarks });
    }
    if (body.intent === "undo" && typeof body.id === "number") {
      const undone = await undoPataragVersion(DB, body.id, body.base, admin.email);
      if (!undone) return Response.json({ error: "Այդ տարբերակը չկա։" }, { status: 404 });
      return Response.json(undone);
    }
    if (body.intent === "restore" && typeof body.id === "number") {
      const old = body.id === 0 ? repoPataragBook() : await getPataragVersion(DB, body.id);
      if (!old) return Response.json({ error: "Այդ տարբերակը չկա։" }, { status: 404 });
      const saved = await savePataragBook(DB, old, body.base, body.id === 0 ? "Վերադարձ՝ գրքի սկզբնական տարբերակին" : `Վերադարձ՝ տարբերակ ${body.id}-ին`, admin.email);
      return Response.json({ version: saved.id });
    }
  } catch (error) {
    if (error instanceof StaleVersionError) return Response.json({ error: STALE }, { status: 409 });
    return Response.json({ error: `Չպահպանվեց. ${error instanceof Error ? error.message : "սխալ"}` }, { status: 400 });
  }
  return Response.json({ error: "Սխալ հարցում։" }, { status: 400 });
}
