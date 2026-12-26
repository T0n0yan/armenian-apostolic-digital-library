import { tidyTitle, type GuideMore } from "../utils/guide-more";
import type { GuideBlock } from "../utils/guides";
import type { GroupKey } from "./groups";

/** Որ վերնագրով մասն է արդեն պատասխանում նույն հարցին. այդ դեպքում կարճ տարբերակը էջում չի կրկնվում։ */
const SAME: Record<"text" | "prepare" | "steps" | "why", RegExp> = {
  text: /^Ի՞նչ է(?: խորհուրդը)?$/u,
  prepare: /^Պայմանները$|^Ո՞վ կարող է|^Ի՞նչ է պետք/u,
  steps: /կատարվում|^Երեք քայլը$/u,
  why: /^Ինչո՞ւ (?:և|է պետք)|^Աստվածաշնչում/u,
};

/** Երկար մասերից որոնք են գործնական. դրանք «Ինչ անել» բաժնում են (groups.ts)։ */
const DOING = /^Երեք քայլը$|^Ի՞նչ է պետք|^Ո՞վ կարող է|^Որքա՞ն հաճախ/u;

type Named = { id: string; title: string; group?: GroupKey };
/** `verse`՝ Աստվածաշնչի խոսքերի մասը, գրվում են թռչնատառով (prose.tsx)։ */
export type DetailPart = (Named & { text: string; verse?: boolean; /** Այս մասի տակ են բլոկի հղումները։ */ links?: boolean }) | (Named & { own: Partial<GuideBlock> });

/** Խորհրդի կամ կարգի էջի մասերը. ամեն բան գրված է մեկ անգամ (տիրոջ որոշում, 2026-12-23)։ */
export function detailParts(block: GuideBlock, more: GuideMore): DetailPart[] {
  const long = more.sections.map((section, index): DetailPart => {
    const title = tidyTitle(section.title) || "Մանրամասն";
    return { id: `part-${index}`, title, text: section.text, group: DOING.test(title) ? "do" : undefined, links: SAME.prepare.test(title) || undefined, verse: title.startsWith("Աստվածաշնչում") || undefined };
  });
  const told = (key: keyof typeof SAME) => long.some((part) => SAME[key].test(part.title));
  const short = (key: keyof typeof SAME, title: string, own: Partial<GuideBlock>): DetailPart[] => block[key] && !told(key) ? [{ id: key, title, own, group: key === "prepare" || key === "steps" ? "do" : undefined }] : [];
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

/** Տեքստը՝ առանց վերջի կետի կամ «…»-ի, համեմատելու համար։ */
export const ending = (value = "") => value.replace(/[։.…\s]+$/u, "");

// Ինչ է անում այս ֆայլը. խորհրդի և կարգի էջը բաժանում է մասերի առանց կրկնության (կարճ տեքստը չի երևում, եթե նույնը երկար մասում կա). կանչում է topics.tsx-ը։
