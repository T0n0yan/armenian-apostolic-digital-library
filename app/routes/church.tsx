import { env } from "cloudflare:workers";
import type { Route } from "./+types/church";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { ChurchHome } from "../components/church/church-home";
import { CHURCH_SUBTITLE, CHURCH_TITLE } from "../data/church";
import { CHURCH_SECTIONS, churchSectionPath } from "../data/church-sections";
import { listOverrides } from "../data/calendar.server";
import { remember } from "../data/memory-cache.server";
import { loadTextEdits } from "../data/content-edits.server";
import { applyTextEdits } from "../utils/content-edits";
import { getTodayAndNext } from "../utils/church-calendar";
import { yerevanDay } from "../utils/liturgy";
import { seoMeta } from "../utils/seo";

export function meta({}: Route.MetaArgs) {
  return seoMeta({ title: `${CHURCH_TITLE} — Apostolic.am`, description: `${CHURCH_SUBTITLE}՝ պարզ և կարճ։`, path: "/church" });
}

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

export default function Church({ loaderData }: Route.ComponentProps) {
  return <ChurchHome data={loaderData} situations="cards" />;
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի գլխավոր էջը (/church)՝ «Այսօր», «Ի՞նչ անել, երբ…», 6 բաժինը (app/data/church-sections.ts)։ Էջի մարմինը՝ components/church/church-home.tsx, loader-ը օգտագործում է նաև /church/v1-ը։
