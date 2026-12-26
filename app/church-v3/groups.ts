import type { ReactNode } from "react";

/** Երկար էջի երեք բաժինը (տիրոջ հետ ընտրած ձևը, 2026-12-25)։ */
export type GroupKey = "do" | "know" | "ask";
const LABELS: [GroupKey, string][] = [["do", "Ինչ անել"], ["know", "Իմանալ"], ["ask", "Հարցեր"]];
export type Group = { key: GroupKey; label: string; sections: Section[]; /** Մեկ-երկու մաս է. տեքստերը միշտ բաց են։ */ loose: boolean };

/** Էջի մեկ մասը՝ առանձին քարտ աջում և մեկ տող ձախի ցանկում։ */
export type Section = {
  id: string;
  title: string;
  /** Իսկական համարը (օր.՝ հոգևոր աստիճանը). երբ կա, ցանկում հերթական համարի փոխարեն այն է։ */
  number?: string;
  /** Կարճ անունը ցանկում։ */
  name: string;
  tag?: { label: string; canon: boolean };
  when?: string;
  /** Այս մասի հղումը («Կիսվել»)։ */
  share?: string | (() => string);
  /** Բացվող տողերով քարտ. տողերը գնում են մինչև քարտի եզրը։ */
  rows?: boolean;
  /** Երկար էջի որ բաժնում է (groups.ts). չկա՝ «Իմանալ»։ */
  group?: GroupKey;
  /** Երկար էջը բացելիս արդեն բաց է։ */
  first?: boolean;
  /** Ներսի ենթավերնագրերը (h3-ի տեքստը). երկար էջում կոճակներ են, որոնք տանում են հենց այդ տեղը։ */
  subs?: string[];
  body: ReactNode;
};

/** Մինչև այսքան մասով էջը չի բաժանվում. տեքստերը բաց են՝ մեկը մյուսի տակ (columns.tsx)։ */
const FEW = 5;
export const isShort = (sections: Section[]) => sections.length <= FEW;

export function groupsOf(sections: Section[]): Group[] {
  return LABELS.map(([key, label]) => ({ key, label, sections: sections.filter((section) => (section.group ?? "know") === key) }))
    .filter((group) => group.sections.length)
    .map((group) => ({ ...group, loose: group.sections.length < 3 }));
}

/** Որ բաժնից է սկսվում էջը. «Ինչ անել»-ից՝ միայն երբ այնտեղ քայլ առ քայլ պատասխան կա, այլապես՝ «Իմանալ»-ից։ */
export function firstGroup(groups: Group[]) {
  const steps = groups.findIndex((group) => group.key === "do" && group.sections.some((section) => section.first));
  return steps >= 0 ? steps : Math.max(0, groups.findIndex((group) => group.key === "know"));
}

/** Էջը բացելիս արդեն բաց մասը՝ միայն սկզբնական բաժնում. մյուսներում նախ երևում են բոլոր վերնագրերը։ */
export function openAtFirst(groups: Group[]) {
  const group = groups[firstGroup(groups)];
  return group && !group.loose ? group.sections.find((section) => section.first)?.id ?? null : null;
}

// Ինչ է անում այս ֆայլը. թեմայի էջի մասերը բաժանում է «Ինչ անել», «Իմանալ», «Հարցեր» բաժինների. կանչում են topics.tsx-ը և tabs.tsx-ը։
