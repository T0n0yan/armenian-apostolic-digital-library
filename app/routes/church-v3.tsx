// «Կարգեր և վարքեր»-ի փորձնական տարբերակ (v3). լիաէկրան սլայդեր 3D նկարներով։ /church-ին չի դիպչում։
import { env } from "cloudflare:workers";
import type { ShouldRevalidateFunctionArgs } from "react-router";
import type { Route } from "./+types/church-v3";
import { buildDecks, buildMoments } from "../church-v3/decks.server";
import { slideOf } from "../church-v3/parts";
import { V3_ROOT, viewFromPath } from "../church-v3/path";
import { loadTopic } from "../church-v3/topic.server";
import { Experience } from "../church-v3/experience";
import { CHURCH_TITLE } from "../data/church";
import { CHURCH_SECTIONS } from "../data/church-sections";
import { SITUATIONS } from "../data/situations";
import { loadTextEdits } from "../data/content-edits.server";
import { applyTextEdits } from "../utils/content-edits";

export function meta({ loaderData, params }: Route.MetaArgs) {
  const view = loaderData && viewFromPath(params["*"], loaderData.decks);
  const title = view?.kind === "when" ? "Ի՞նչ անել, երբ…" : view?.deck ? (view.kind === "read" ? loaderData!.decks[view.deck][view.index].title : loaderData!.decks[""].find((slide) => slide.slug === view.deck)?.title) : CHURCH_TITLE;
  return [{ title: `${title ?? CHURCH_TITLE} (v3) — Apostolic.am` }, { name: "robots", content: "noindex" }];
}

export async function loader({ params }: Route.LoaderArgs) {
  const edits = await loadTextEdits(env.DB, "section:");
  const decks = buildDecks(applyTextEdits(CHURCH_SECTIONS, edits, "section:", (item) => item.key));
  const view = viewFromPath(params["*"], decks);
  if (!view) throw new Response("Not found", { status: 404 });
  const situations = await loadTextEdits(env.DB, "situation:");
  // Ուղիղ հղումով բացված թեմայի տեքստը՝ միանգամից էջի հետ, մյուսները բերվում են բացելիս (topic.ts)
  const topic = view.kind === "read" ? { path: slideOf(view, decks).to, value: await loadTopic(env.DB, slideOf(view, decks).to) } : null;
  return { decks, topic, moments: buildMoments(applyTextEdits(SITUATIONS, situations, "situation:", (item) => item.id), decks) };
}

/** v3-ի ներսում անցնելիս սերվերին նորից չդիմել. բոլոր սլայդներն արդեն այստեղ են։ */
export function shouldRevalidate({ currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  return currentUrl.pathname.startsWith(V3_ROOT) && nextUrl.pathname.startsWith(V3_ROOT) ? false : defaultShouldRevalidate;
}

export default function ChurchV3({ loaderData, params }: Route.ComponentProps) {
  const view = viewFromPath(params["*"], loaderData.decks) ?? { kind: "deck" as const, deck: "", index: 0 };
  return <Experience decks={loaderData.decks} moments={loaderData.moments} topic={loaderData.topic} route={view} />;
}

// Ինչ է անում այս ֆայլը. /church/v3 և նրա ներսի բոլոր հասցեները մեկ էջով, որ 3D-ն անցումների ժամանակ չընդհատվի։
