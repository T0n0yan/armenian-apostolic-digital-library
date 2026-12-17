import { env } from "cloudflare:workers";
import type { Route } from "./+types/admin-texts-export";
import { requireOwner } from "../auth/admin.server";
import { exportContent } from "../data/content-edits.server";

export async function loader({ request }: Route.LoaderArgs) {
  await requireOwner(request, env.DB);
  const data = await exportContent(env.DB);
  const day = data.exported_at.slice(0, 10);
  return new Response(JSON.stringify(data), {
    headers: { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="apostolic-texts-${day}.json"`, "cache-control": "no-store" },
  });
}

// Ինչ է անում այս ֆայլը. /admin/texts/export. տալիս է «Կարգեր և վարքեր»-ի բոլոր տեքստերը մեկ JSON ֆայլով (միայն տիրոջը)։
