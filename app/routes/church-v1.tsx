// «Կարգեր և վարքեր»-ի փորձնական տարբերակ (v1). նույն էջը, բայց «Ի՞նչ անել, երբ…»-ը մագաղաթի մեջ է։
import { env } from "cloudflare:workers";
import type { Route } from "./+types/church-v1";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { ChurchHome } from "../components/church/church-home";
import { listOverrides } from "../data/calendar.server";
import { CHURCH_TITLE } from "../data/church";
import { CHURCH_SECTIONS, churchSectionPath } from "../data/church-sections";
import { loadTextEdits } from "../data/content-edits.server";
import { remember } from "../data/memory-cache.server";
import { getTodayAndNext } from "../utils/church-calendar";
import { applyTextEdits } from "../utils/content-edits";
import { yerevanDay } from "../utils/liturgy";

export async function loader({ request }: Route.LoaderArgs) {
  const admin = await getOptionalTelegramAdmin(request, env.DB).catch(() => null);
  const day = yerevanDay();
  const overrides = await Promise.all([0, 1].map((shift) => {
    // Այս և հաջորդ տարվա ուղղումները՝ նույնը, ինչ օրացույցն է ցույց տալիս («Հաջորդը»-ն էլ համընկնում է)
    const year = Number(day.slice(0, 4)) + shift;
    return remember(env.DB, `calendar-${year}`, 600_000, () => listOverrides(env.DB, year)).catch(() => []);
  })).then((lists) => lists.flat());
  const textEdits = await loadTextEdits(env.DB, "section:", "situation:");
  return {
    textEdits,
    editor: can(admin, "guides"),
    today: getTodayAndNext(day, overrides),
    sections: applyTextEdits(CHURCH_SECTIONS, textEdits, "section:", (item) => item.key).map(({ key, title, intro, icon }) => ({ key, title, text: intro, icon, to: churchSectionPath(key) })),
  };
}

export function meta({}: Route.MetaArgs) {
  return [{ title: `${CHURCH_TITLE} (v1) — Apostolic.am` }, { name: "robots", content: "noindex" }];
}

export default function ChurchV1({ loaderData }: Route.ComponentProps) {
  return <ChurchHome data={loaderData} situations="parchment" />;
}

// Ինչ է անում այս ֆայլը. /church/v1՝ «Կարգեր և վարքեր»-ը մագաղաթով, որ տերը համեմատի /church-ի քարտերի հետ։
