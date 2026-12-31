import { env } from "cloudflare:workers";

import type { Route } from "./+types/admin-workshop-api";
import { requirePermission, requireSameOrigin } from "../auth/admin.server";
import { create, list, open, putCover, putImage, putModel, putScan, readFile, Refuse, revision, save, setDeleted, type Store } from "../data/workshop.server";

const SPACES = ["out", "in"];

/** Նույն հասցեները, ինչ Mac-ի ծրագրում (tools/workshop/server/api.mjs), որ էջը երկու տեղում էլ նույնը լինի։ */
async function answer(request: Request, path: string): Promise<unknown> {
  const { DB: db, MEDIA: files } = env as unknown as { DB: D1Database; MEDIA: R2Bucket }, store: Store = { db, files };
  const [top, id, ...rest] = path.split("/"), query = new URL(request.url).searchParams, space = query.get("space") ?? "";
  if (top !== "churches") throw new Refuse(404, "Չկա");
  if (!id) return request.method === "POST" ? create(store, await body(request)) : list(store, query.has("deleted"));
  switch (`${request.method} ${rest[0] ?? ""}`) {
    case "GET ": return open(store, id);
    case "PUT ": return save(store, id, await body(request));
    case "DELETE ": return setDeleted(store, id, true);
    case "POST restore": return setDeleted(store, id, false);
    case "GET rev": return revision(store, id);
    case "GET file": return readFile(store, id, rest.slice(1).join("/"));
    case "POST image": return putImage(store, id, request);
    case "POST cover": return putCover(store, id, request);
    case "POST scan-file": if (SPACES.includes(space)) return putScan(store, id, space, request); break;
    case "POST export": if (SPACES.includes(space)) return putModel(store, id, space, request); break;
  }
  throw new Refuse(404, "Չկա");
}

async function body(request: Request): Promise<unknown> {
  try { return await request.json(); } catch { throw new Refuse(400, "Սխալ տվյալ"); }
}

async function handle({ request, params }: Route.LoaderArgs | Route.ActionArgs) {
  const headers = { "cache-control": "no-store" };
  try {
    await requirePermission(request, env.DB, "workshop");
    if (request.method !== "GET" && request.method !== "HEAD") requireSameOrigin(request);
    const result = await answer(request, params["*"] ?? "");
    return result instanceof Response ? result : Response.json(result ?? {}, { headers });
  } catch (error) {
    if (error instanceof Refuse) return Response.json({ error: error.message }, { status: error.status, headers });
    if (error instanceof Response) return Response.json({ error: "Մուտքն ավարտվել է կամ իրավունք չկա։ Նորից մտիր կայք։" }, { status: error.status, headers });
    console.error("workshop", error);
    return Response.json({ error: "Ինչ-որ բան չստացվեց։ Փորձիր նորից։" }, { status: 500, headers });
  }
}
export const loader = handle;
export const action = handle;

// Ինչ է անում այս ֆայլը. /admin/workshop/api/*. արհեստանոցի հարցումները, միայն «workshop» իրավունքով ադմինին. կանչում է app/workshop/server.ts-ը։
