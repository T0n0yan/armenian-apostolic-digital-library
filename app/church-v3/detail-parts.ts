import { tidyTitle, type GuideMore } from "../utils/guide-more";
import type { GuideBlock } from "../utils/guides";

/** Որ վերնագրով մասն է արդեն պատասխանում նույն հարցին. այդ դեպքում կարճ տարբերակը էջում չի կրկնվում։ */
const SAME: Record<"text" | "prepare" | "steps" | "why", RegExp> = {
  text: /^Ի՞նչ է(?: խորհուրդը)?$/u,
  prepare: /^Պայմանները$|^Ո՞վ կարող է|^Ի՞նչ է պետք/u,
  steps: /կատարվում|^Երեք քայլը$/u,
  why: /^Ինչո՞ւ (?:և|է պետք)|^Աստվածաշնչում/u,
};

export type DetailPart = { id: string; title: string; text: string } | { id: string; title: string; own: Partial<GuideBlock> };

/** Խորհրդի կամ կարգի էջի մասերը. ամեն բան գրված է մեկ անգամ (տիրոջ որոշում, 2026-12-23)։ */
export function detailParts(block: GuideBlock, more: GuideMore): DetailPart[] {
  const long = more.sections.map((section, index): DetailPart => ({ id: `part-${index}`, title: tidyTitle(section.title) || "Մանրամասն", text: section.text }));
  const told = (key: keyof typeof SAME) => long.some((part) => SAME[key].test(part.title));
  const short = (key: keyof typeof SAME, title: string, own: Partial<GuideBlock>): DetailPart[] => block[key] && !told(key) ? [{ id: key, title, own }] : [];
  const what = long.findIndex((part) => SAME.text.test(part.title));
  return [
    ...(what >= 0 ? [long[what]] : short("text", "Ի՞նչ է", { text: block.text })),
    ...short("prepare", "Ինչպե՞ս պատրաստվել", { prepare: block.prepare }),
    ...short("steps", "Ընթացքը", { steps: block.steps }),
    ...long.filter((_, index) => index !== what),
    ...(block.prayer ? [{ id: "prayer", title: "Աղոթքը", own: { prayer: block.prayer } }] : []),
    ...short("why", "Ինչո՞ւ", { text: block.why }),
  ];
}

// Ինչ է անում այս ֆայլը. խորհրդի և կարգի էջը բաժանում է մասերի առանց կրկնության (կարճ տեքստը չի երևում, եթե նույնը երկար մասում կա). կանչում է topics.tsx-ը։
