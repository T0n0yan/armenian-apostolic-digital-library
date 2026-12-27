import { env } from "cloudflare:workers";
import type { Route } from "./+types/church-v3-topic";
import { loadTopic } from "../church-v3/content.server";

export async function loader({ request }: Route.LoaderArgs) {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  return Response.json(await loadTopic(env.DB, path), { headers: { "cache-control": "public, max-age=300" } });
}

// Ինչ է անում այս ֆայլը. /api/church-v3-topic՝ «Կարգեր և վարքեր»-ի մեկ էջի տեքստը (app/church-v3/content.server.ts)։
