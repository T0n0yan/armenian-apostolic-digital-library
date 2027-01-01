import { env } from "cloudflare:workers";

import type { Route } from "./+types/search-index";
import { buildSearchIndex } from "../data/search-index.server";
import { storedIndex } from "../data/stored-index.server";

/** GET /api/search-index?v=<տարբերակ>՝ բոլոր նյութերի վերնագրերը, բաժինները և նկարները։ */
export function loader({ request }: Route.LoaderArgs) {
  return storedIndex(request, { path: "/api/search-index", key: "public-index/title/current.json", form: 2, build: (version) => buildSearchIndex(env.DB, version) });
}

// Ինչ է անում այս ֆայլը. վերնագրերի ցուցակը հեռախոսի որոնման համար (app/utils/local-search.ts)։
