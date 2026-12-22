// /church/v3-ի սլայդերը՝ կառուցված մեր 6 բաժնից (app/data/church-sections.ts)։
// Ֆոնը և տեքստի գույները կայքինն են (color.ts, readPalette), այստեղ միայն ժամանակավոր նկարի գույնն է։
import type { ChurchSection } from "../data/church-sections";
import { churchSectionPath } from "../data/church-sections";
import type { Decks, Slide } from "./types";

/** Ժամանակավոր «նկարների» գույները՝ մեր ոսկեգույնի և մանուշակագույնի շրջանակում, մինչև իսկական նկարները։ */
export const PAINTS = ["#7d3c56", "#8f5f1c", "#5c326d", "#8a4a2c", "#5f5a2c", "#6b4a3a"];

const letter = (index: number) => String.fromCharCode(0x531 + index);

function pageSlug(to: string, taken: Set<string>) {
  const full = to.replace(/^\//, "").replace(/[/#]+/g, "-");
  const short = full.split("-").length > 1 ? to.split(/[/#]/).pop()! : full;
  let slug = taken.has(short) ? full : short;
  for (let turn = 2; taken.has(slug); turn++) slug = `${short}-${turn}`;
  taken.add(slug);
  return slug;
}

export function buildDecks(sections: ChurchSection[]): Decks {
  const decks: Decks = { "": [] };
  sections.forEach((section, order) => {
    decks[""].push({
      id: section.key, slug: section.key, title: section.title, text: section.intro, to: churchSectionPath(section.key),
      paint: PAINTS[order % PAINTS.length], letter: letter(order), note: `${section.items.length} թեմա`,
    });
    const taken = new Set<string>();
    decks[section.key] = section.items.map((item, index): Slide => ({
      id: `${section.key}/${index}`, slug: pageSlug(item.to, taken), title: item.title, text: item.text, to: item.to,
      paint: PAINTS[(index + order) % PAINTS.length], letter: letter(index), note: `${index + 1} / ${section.items.length}`,
    }));
  });
  return decks;
}

// Ինչ է անում այս ֆայլը. 6 բաժնից և նրանց թեմաներից սարքում է v3-ի սլայդերը (գույներ, հասցեներ, ժամանակավոր նկարի գույն)։
