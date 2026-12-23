import { redirect } from "react-router";
import { env } from "cloudflare:workers";
import type { Route } from "./+types/church-v3-old";
import { loadFrame } from "../church-v3/content.server";

/** Փորձնական /church/v3 հասցեները՝ հիմնականին։ */
export async function loader({ params }: Route.LoaderArgs) {
  const [section, page] = (params["*"] ?? "").split("/").filter(Boolean);
  if (!section || section === "when") throw redirect(section ? "/church/when" : "/church", 301);
  const { decks } = await loadFrame(env.DB);
  const topic = (Object.hasOwn(decks, section) ? decks[section] : []).find((slide) => slide.to.split("/").pop() === page && !slide.out);
  throw redirect(topic?.to ?? decks[""].find((slide) => slide.slug === section)?.to ?? "/church", 301);
}

// Ինչ է անում այս ֆայլը. /church/v3/… → /church/… (նոր դիզայնը 2026-12-23-ից հիմնականն է)։
