// «Կարգեր և վարքեր»-ի սլայդերը՝ կառուցված մեր 6 բաժնից (app/data/church-sections.ts)։
// Ֆոնը և տեքստի գույները կայքինն են (color.ts, readPalette), այստեղ միայն ժամանակավոր նկարի գույնն է։
import type { ChurchSection, ChurchSectionItem } from "../data/church-sections";
import { churchSectionPath } from "../data/church-sections";
import { inSituationList, situationHref, type Situation } from "../data/situations";
import type { Guide } from "../utils/guides";
import { newAddress, viewFromPath } from "./path";
import type { Decks, Moment, Slide } from "./types";

/** Ժամանակավոր «նկարների» գույները՝ մեր ոսկեգույնի և մանուշակագույնի շրջանակում, մինչև իսկական նկարները։ */
export const PAINTS = ["#7d3c56", "#8f5f1c", "#5c326d", "#8a4a2c", "#5f5a2c", "#6b4a3a"];

const letter = (index: number) => String.fromCharCode(0x531 + index);

/** Հասցեի #մասը դառնում է առանձին էջ. /church/rites#matagh → /church/rites/matagh։ */
export const pageAddress = (to: string) => to.replace("#when-", "/").replace("#", "/");

/** Տողի կարճ բացատրությունը՝ առաջին նախադասությունը։ */
const firstLine = (text: string) => {
  const line = text.split(/(?<=[։.])\s|\n/u)[0].replace(/\s*⚑\s*Ճշտել\.?/gu, "").replace(/[։.]$/u, "").trim();
  return line.length > 110 ? `${line.slice(0, 105).replace(/\s+\S*$/u, "")}…` : line;
};

/** Բաժնի գլխավոր ուղեցույցի (օր.՝ Ծիսակարգեր) այն մասերը, որոնք բաժնի ցուցակում չկան՝ վերջում ավելացրած։ */
function restOfHome(section: ChurchSection, guides: Guide[]): ChurchSectionItem[] {
  const guide = guides.find((item) => item.kind === "guide" && section.home === `/church/${item.slug}`);
  if (!guide) return [];
  const known = new Set(section.items.map((item) => pageAddress(item.to)));
  return guide.body.blocks.filter((block) => !known.has(`${section.home}/${block.id}`) && block.id !== "burial")
    .map((block) => ({ title: block.title, text: firstLine(block.when || block.text), to: `${section.home}#${block.id}` }));
}

export function buildDecks(sections: ChurchSection[], guides: Guide[] = []): Decks {
  const decks: Decks = { "": [] };
  sections.forEach((section, order) => {
    const items = [...section.items, ...restOfHome(section, guides)];
    decks[""].push({
      id: section.key, slug: section.key, title: section.title, text: section.intro, to: churchSectionPath(section.key),
      paint: PAINTS[order % PAINTS.length], letter: letter(order), note: `${items.length} թեմա`,
    });
    decks[section.key] = items.map((item, index): Slide => ({
      id: `${section.key}/${index}`, slug: "", title: item.title, text: item.text, to: pageAddress(item.to),
      ...(item.to.includes("#") ? { alias: item.to } : section.home && item.to.startsWith(`${section.home}/`) ? { alias: item.to.replace(/\/([^/]+)$/, "#$1") } : {}),
      ...(item.to.startsWith("/church/") ? {} : { out: true as const }),
      paint: PAINTS[(index + order) % PAINTS.length], letter: letter(index), note: `${index + 1} / ${items.length}`,
    }));
  });
  return decks;
}

/** «Ի՞նչ անել, երբ…»-ի տողերը՝ ամբողջ պատասխանով և իր թեմայի էջով։ */
export function buildMoments(situations: Situation[], decks: Decks): Moment[] {
  return situations.filter(inSituationList).map((item) => {
    const to = situationHref(item);
    const [path, hash] = to.split("#");
    // Իրավիճակը, որի թեման նույն անունով էջ ունի (տնօրհնեք), տանում է այնտեղ
    const same = decks.rites?.find((slide) => slide.to.endsWith(`/${item.id}`))?.to;
    const page = viewFromPath(newAddress(path, hash ? `#${hash}` : "", decks) ?? (item.home ? path : same ?? path), decks);
    const { id, title, short, steps, prepare, whom, faq, related } = item;
    return { id, title, short, steps, prepare, whom, faq, related, to, inside: page?.kind === "read" ? page : null };
  });
}

// Ինչ է անում այս ֆայլը. 6 բաժնից և նրանց թեմաներից սարքում է նոր դիզայնի սլայդերը (հասցեներ, ժամանակավոր նկարի գույն)։
