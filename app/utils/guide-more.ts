import type { GuideFaq } from "./guides";

export type GuideMore = { sections: { title: string; text: string }[]; faq: GuideFaq[]; sources: string[] };

/** Վերնագրի վերջի կետը պետք չէ («Ի՞նչ են ասում Եկեղեցու հայրերը․»). բազմակետը մնում է։ */
export const tidyTitle = (title: string) => title.trim().replace(/(?<![.․…])[.․։:]$/u, "").trim();

/**
 * «Մանրամասն» տեքստը՝ մասերի բաժանված. «## Վերնագիր» տողը նոր մաս է, «? Հարց» տողը՝ նոր հարց
 * (պատասխանը՝ հաջորդ տողերը), «Աղբյուր. …» տողը՝ աղբյուր։ «### …» տողը մնում է մասի տեքստում՝ որպես ենթավերնագիր (church-v3/prose.tsx)։ Առաջին վերնագրից առաջ եկած տեքստը՝ մաս առանց վերնագրի։
 * «// …» տողը մեկնաբանություն է. մնում է ադմինում, կայքում և որոնման մեջ չի երևում (դեռ քահանայի պատասխանին սպասող տեքստ)։
 */
export function parseGuideMore(input: string): GuideMore {
  const result: GuideMore = { sections: [], faq: [], sources: [] };
  let current: { title: string; lines: string[]; faq: boolean } | null = null;
  const flush = () => {
    if (!current) return;
    const text = current.lines.join("\n").trim();
    if (current.faq) { if (current.title && text) result.faq.push({ q: current.title, a: text }); }
    else if (current.title || text) result.sections.push({ title: current.title, text });
    current = null;
  };
  for (const line of input.replace(/\r\n?/gu, "\n").split("\n")) {
    if (line.startsWith("//")) continue;
    if (line.startsWith("## ")) { flush(); current = { title: line.slice(3).trim(), lines: [], faq: false }; }
    else if (line.startsWith("? ")) { flush(); current = { title: line.slice(2).trim(), lines: [], faq: true }; }
    else if (line.startsWith("Աղբյուր. ")) result.sources.push(line.slice("Աղբյուր. ".length).trim());
    else (current ??= { title: "", lines: [], faq: false }).lines.push(line);
  }
  flush();
  return result;
}

// Ինչ է անում այս ֆայլը. ուղեցույցի «Մանրամասն» տեքստը բաժանում է մասերի, հարցերի և աղբյուրների. կանչում են church-v3/topics.tsx-ը և linked-questions.server.ts-ը։
