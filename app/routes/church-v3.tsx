// «Կարգեր և վարքեր»-ի փորձնական տարբերակ (v3). լիաէկրան սլայդեր 3D նկարներով։ /church-ին չի դիպչում։
import { env } from "cloudflare:workers";
import type { ShouldRevalidateFunctionArgs } from "react-router";
import type { Route } from "./+types/church-v3";
import { buildDecks } from "../church-v3/decks.server";
import { V3_ROOT, viewFromPath } from "../church-v3/path";
import { Experience } from "../church-v3/experience";
import { CHURCH_TITLE } from "../data/church";
import { CHURCH_SECTIONS } from "../data/church-sections";
import { loadTextEdits } from "../data/content-edits.server";
import { applyTextEdits } from "../utils/content-edits";

export function meta({ loaderData, params }: Route.MetaArgs) {
  const view = loaderData && viewFromPath(params["*"], loaderData.decks);
  const title = view?.deck ? (view.kind === "read" ? loaderData!.decks[view.deck][view.index].title : loaderData!.decks[""].find((slide) => slide.slug === view.deck)?.title) : CHURCH_TITLE;
  return [{ title: `${title ?? CHURCH_TITLE} (v3) — Apostolic.am` }, { name: "robots", content: "noindex" }];
}

export async function loader({ params }: Route.LoaderArgs) {
  const edits = await loadTextEdits(env.DB, "section:");
  const decks = buildDecks(applyTextEdits(CHURCH_SECTIONS, edits, "section:", (item) => item.key));
  if (!viewFromPath(params["*"], decks)) throw new Response("Not found", { status: 404 });
  return { decks };
}

/** v3-ի ներսում անցնելիս սերվերին նորից չդիմել. բոլոր սլայդներն արդեն այստեղ են։ */
export function shouldRevalidate({ currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname.startsWith(V3_ROOT) && nextUrl.pathname.startsWith(V3_ROOT) ? false : defaultShouldRevalidate;
}

export default function ChurchV3({ loaderData, params }: Route.ComponentProps) {
  const view = viewFromPath(params["*"], loaderData.decks) ?? { kind: "deck" as const, deck: "", index: 0 };
  return <Experience decks={loaderData.decks} route={view} />;
}

// Ինչ է անում այս ֆայլը. /church/v3 և նրա ներսի բոլոր հասցեները մեկ էջով, որ 3D-ն անցումների ժամանակ չընդհատվի։
