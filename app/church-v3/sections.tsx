// Թեմայի տեքստերը դարձնում է էջի մասեր (Section)։ Էջի տեսակները՝ topics.tsx։
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { EditTextLink } from "../components/edit-text-link";
import { BlockParts, Steps } from "../components/guide-parts";
import { parseGuideMore, tidyTitle } from "../utils/guide-more";
import { GUIDE_TAGS, type GuideBlock } from "../utils/guides";
import { onSummaryClick } from "../utils/smooth-details";
import type { Section } from "./groups";
import { prose, Prose } from "./prose";
import type { OpenSituation, Slide } from "./types";

export const text = (value: string) => <Prose text={value} />;

/** Բացվող հարցեր՝ էջի ոճով։ */
export function Folds({ items, id }: { items: { q: string; a: string }[]; id?: string }) {
  return <div className="v3-faq">{items.map((item, index) => <details key={item.q} id={id ? `${id}-${index}` : undefined} data-find-group className="group">
    <summary onClick={onSummaryClick}><span>{item.q}</span><ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} /></summary>
    <div>{text(item.a)}</div>
  </details>)}</div>;
}

const DRAFT = "⚑ Ճշտել";
/** «9. Կաթողիկոս» → «Կաթողիկոս» (համարը ցանկում է)։ */
const bare = (title: string) => tidyTitle(title.replace(/^\d+\.\s*/u, ""));
export const asks = (items: { q: string; a: string }[], id: string, title = "Հաճախ հարցնում են"): Section[] => items.length ? [{ id, title, name: "Հարցեր", rows: true, group: "ask", body: <Folds items={items} id="faq" /> }] : [];

/** Բլոկի ներսի ենթավերնագրերը՝ ինչպես գրում է BlockParts-ը։ «Ինչո՞ւ»-ն չկա. գրեթե ամեն մասում է և ոչինչ չի տարբերում։ */
const subsOf = (block: GuideBlock, more: ReturnType<typeof parseGuideMore> | null) => [
  ...(block.prepare ? ["Ինչպե՞ս պատրաստվել"] : []), ...(block.steps ? ["Ընթացքը"] : []), ...(block.address ? ["Ինչպե՞ս դիմել"] : []),
  ...(more?.sections.map((section) => tidyTitle(section.title)).filter(Boolean) ?? []),
];

/** Ուղեցույցի մեկ մասը՝ մեկ քարտ (տեքստ, «Ինչո՞ւ», «Մանրամասն» մասերը)։ */
export function blockSection(block: GuideBlock, path: string, draft: boolean, video?: string): Section {
  const more = block.more ? parseGuideMore(block.more) : null;
  return {
    id: block.id, number: block.title.match(/^\d+(?=\.)/u)?.[0], title: bare(block.title), name: bare(block.title).replace(/\s*\(.*\)$/u, ""), when: block.when, share: `${path}#${block.id}`,
    subs: subsOf(block, more),
    tag: draft ? { label: DRAFT, canon: false } : block.tag ? { label: GUIDE_TAGS[block.tag].label, canon: block.tag === "canon" } : undefined,
    body: <>
      {/* Քարտի վերևում «⚑ Ճշտել» արդեն կա, տեքստի վերջում երկրորդ անգամ չենք գրում */}
      <BlockParts block={draft ? { ...block, text: block.text.replace(/([։.])\s*⚑\s*Ճշտել\s*$/u, "$1") } : block} video={video} />
      {more?.sections.map((section, index) => <div key={index}>{section.title ? <h3 className="v3-sub">{tidyTitle(section.title)}</h3> : null}{text(section.text)}</div>)}
      {more?.faq.length ? <Folds items={more.faq} /> : null}
    </>,
  };
}

/** «Երբ»-ը, որ արդեն գրված է վերնագրի տակ, քարտում չենք կրկնում։ */
const ending = (value = "") => value.replace(/[։.…\s]+$/u, "");
export const unsaid = (block: GuideBlock, slide: Slide): GuideBlock => ending(block.when) === ending(slide.text) ? { ...block, when: undefined } : block;
export const blank = (block: GuideBlock): GuideBlock => ({ ...block, text: "", prepare: "", steps: "", prayer: "", why: "", address: "", links: undefined, more: undefined });

/** Մեկ կարգի էջ (օր.՝ «Տնօրհնեք»). նրա պատրաստությունը, ընթացքը, աղոթքը՝ առանձին քարտերով։ */
export function pieces(block: GuideBlock, draft: boolean, video?: string): Section[] {
  const empty = blank(block);
  const more = block.more ? parseGuideMore(block.more) : null;
  const main = blockSection({ ...empty, text: block.text, why: block.why, address: block.address, links: block.links }, "", draft, video);
  const part = (id: string, title: string, own: Partial<GuideBlock>, group?: Section["group"]): Section[] => Object.values(own)[0] ? [{ id, title, name: title, group, body: <BlockParts block={{ ...empty, ...own }} bare /> }] : [];
  return [
    { ...main, title: "Ի՞նչ է", name: "Ի՞նչ է", first: true, share: undefined },
    ...part("prepare", "Ինչպե՞ս պատրաստվել", { prepare: block.prepare }, "do"),
    ...part("steps", "Ընթացքը", { steps: block.steps }, "do"),
    ...part("prayer", "Աղոթքը", { prayer: block.prayer }),
    ...(more?.sections ?? []).map((section, index) => ({ id: `more-${index}`, title: tidyTitle(section.title) || "Մանրամասն", name: tidyTitle(section.title) || "Մանրամասն", body: text(section.text) })),
    ...asks(more?.faq ?? [], "questions", "Հարցեր"),
  ];
}

/** Իրավիճակի երեք մասը (քայլեր, նախապատրաստել, ում դիմել)։ */
export const situationParts = ({ id, steps, prepare, whom }: OpenSituation): { id: string; title: string; body: ReactNode }[] => [
  { id: `when-${id}`, title: "Քայլեր", body: <Steps lines={steps} /> },
  { id: "prepare", title: "Ի՞նչ նախապատրաստել", body: <ul className={`${prose} v3-ol`}>{prepare.map((thing) => <li key={thing}>{thing}</li>)}</ul> },
  { id: "whom", title: "Ո՞ւմ դիմել", body: text(whom ?? "") },
];

/** «Ի՞նչ անել, երբ…»՝ թեմայի էջի ամենագործնական մասը, միշտ առաջինն է։ */
export function situationSection(item: OpenSituation, index: number): Section {
  const parts = situationParts(item);
  return {
    id: `when-${item.id}`, title: `Ի՞նչ անել, երբ ${item.title.charAt(0).toLocaleLowerCase("hy")}${item.title.slice(1)}`, name: item.title, group: "do", first: index === 0, subs: parts.map((part) => part.title),
    body: <>
      <p className={`${prose} m-0`}>{item.short}</p>
      {parts.map((part) => <div key={part.id}><h3 className="v3-sub">{part.title}</h3>{part.body}</div>)}
      {item.faq?.length ? <Folds items={item.faq} /> : null}
      <EditTextLink editKey={`situation:${item.id}`} />
    </>,
  };
}

// Ինչ է անում այս ֆայլը. ուղեցույցի բլոկից, կարգից և իրավիճակից պատրաստում է էջի մասերը (որ բաժնում է, ինչ ենթավերնագրեր ունի). կանչում է topics.tsx-ը։
