import { env } from "cloudflare:workers";

import type { Route } from "./+types/search-texts";
import { buildSearchTexts } from "../data/search-texts.server";
import { storedIndex } from "../data/stored-index.server";

/** GET /api/search-texts?v=<տարբերակ>՝ բոլոր նյութերի տեքստերը, որ հեռախոսը որոնի ամբողջ գրադարանում։ */
export function loader({ request }: Route.LoaderArgs) {
  return storedIndex(request, { path: "/api/search-texts", key: "public-index/texts/current.json", form: 1, build: (version) => buildSearchTexts(env.DB, version) });
}

// Ինչ է անում այս ֆայլը. գրադարանի տեքստերը հեռախոսի որոնման համար (app/utils/library-search.ts)։
