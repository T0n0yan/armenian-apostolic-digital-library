// /church/v3-ի սլայդերը՝ կառուցված մեր 6 բաժնից (app/data/church-sections.ts)։
// Ամեն սլայդ ունի ֆոն և շեշտ։ Շեշտի գույնը հաջորդ էկրանի ֆոնն է. էկրանի ձախ եզրի գիծը հենց դա է հուշում։
import type { ChurchSection, ChurchSectionKey } from "../data/church-sections";
import { churchSectionPath } from "../data/church-sections";
import { farthest, shiftHue } from "./color";
import type { Decks, Slide } from "./types";

const PALETTE: Record<ChurchSectionKey, [bg: string, accent: string]> = {
  sacraments: ["#1d3b63", "#ecc877"],
  rites: ["#43294f", "#dcc3ea"],
  liturgy: ["#7f1d2b", "#f3d3a6"],
  year: ["#1f4f3d", "#cfe2ae"],
  conduct: ["#9a4226", "#f9dfc2"],
  know: ["#17474f", "#a9d8d2"],
};

/** Ժամանակավոր «նկարների» գույները (մանրանկարչության ներկեր), մինչև իսկական նկարները։ */
const PAINTS = ["#b8392c", "#2f62ad", "#d3952c", "#3e8055", "#96406a", "#2a8a8c", "#c8702f", "#6054a6"];

/** Հարևան սլայդների երանգների թեթև տարբերությունը (աստիճան). բաժնի գույնը պետք է ճանաչելի մնա։ */
const TURNS = [0, -11, 5, -17, 9, -6, 3, -14];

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
    const [bg, accent] = PALETTE[section.key];
    decks[""].push({
      id: section.key, slug: section.key, title: section.title, text: section.intro, to: churchSectionPath(section.key),
      bg, accent, paint: farthest(PAINTS, [bg, accent], order), letter: letter(order), note: `${section.items.length} թեմա`,
    });
    const taken = new Set<string>();
    decks[section.key] = section.items.map((item, index): Slide => {
      const tones = [shiftHue(accent, TURNS[index % TURNS.length]), shiftHue(bg, TURNS[index % TURNS.length] * 1.6)] as const;
      return {
        id: `${section.key}/${index}`, slug: pageSlug(item.to, taken), title: item.title, text: item.text, to: item.to,
        bg: tones[0], accent: tones[1], paint: farthest(PAINTS, tones, index + order), letter: letter(index), note: `${index + 1} / ${section.items.length}`,
      };
    });
  });
  return decks;
}

// Ինչ է անում այս ֆայլը. 6 բաժնից և նրանց թեմաներից սարքում է v3-ի սլայդերը (գույներ, հասցեներ, ժամանակավոր նկարի գույն)։
