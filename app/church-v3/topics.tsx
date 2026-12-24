// Ընթերցման էջի պարունակությունը՝ ըստ տեսակի (ուղեցույց, խորհուրդ, վարքի կանոններ, իրավիճակ)։
import { Check, ChevronDown, Pencil, X } from "lucide-react";
import { lazy, Suspense, type ComponentType } from "react";
import { Link, useRouteLoaderData } from "react-router";
import { SituationSteps } from "../components/church/situation-steps";
import { EditTextLink } from "../components/edit-text-link";
import { kindText, PrayerText, RuleItem, RuleMore } from "../components/etiquette-rule";
import { sourceName } from "../components/etiquette-ui";
import { BlockParts } from "../components/guide-parts";
import { TextWithLists } from "../components/text-with-lists";
import { RULE_KINDS } from "../data/etiquette-types";
import { GUIDE_TAGS, type GuideBlock } from "../utils/guides";
import { parseGuideMore, tidyTitle } from "../utils/guide-more";
import type { TextEdits } from "../utils/content-edits";
import { onSummaryClick } from "../utils/smooth-details";
import { CalendarText } from "./calendar";
import { Columns, type Section } from "./columns";
import { detailParts } from "./detail-parts";
import { hasStructureStage, Structure } from "./structure";
import type { DetailTopic, GuideTopic, RulesTopic, SituationTopic, Slide, Topic } from "./types";

const prose = "reading-body text-ink";
/** Սպասքի 3D ցուցափեղկը ապրում է իր ճյուղում (feat/church-vessels). երբ այն կա, սպասքի էջը ցույց է տալիս 3D-ն, երբ չկա՝ տեքստերը։ */
const galleries = import.meta.glob<{ VesselsGallery: ComponentType<{ edits?: TextEdits }> }>("../vessels3d/gallery.tsx");
const openGallery = Object.values(galleries)[0];
const Vessels = openGallery ? lazy(() => openGallery().then((module) => ({ default: module.VesselsGallery }))) : null;

/** Խմբագրի հղումը (միայն իրավունք ունեցողին է երևում)։ */
export function EditLink({ to, label = "Խմբագրել", right = "guides" }: { to: string; label?: string; right?: string }) {
  const rights = (useRouteLoaderData("root") as { adminPermissions?: string[] } | undefined)?.adminPermissions;
  if (!rights?.includes(right)) return null;
  return <Link className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-gold-bright" to={to}><Pencil aria-hidden="true" size={13} />{label}</Link>;
}

/** Բացվող հարցեր՝ էջի ոճով։ */
export function Folds({ items, id }: { items: { q: string; a: string }[]; id?: string }) {
  return <div className="v3-faq">{items.map((item, index) => <details key={item.q} id={id ? `${id}-${index}` : undefined} data-find-group className="group">
    <summary onClick={onSummaryClick}><span>{item.q}</span><ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} /></summary>
    <div><TextWithLists className={prose} text={item.a} /></div>
  </details>)}</div>;
}

/** Եկեղեցու մասերի կարճ անունները՝ շարքում և 3D մոդելի վրա։ */
const SHORT: Record<string, string> = { types: "Տեսակները", altar: "Ավագ խորան", bema: "Բեմ", curtain: "Վարագույր", dask: "Դաս", atyan: "Ատյան", nave: "Նավ", sacristy: "Ավանդատուն", font: "Ավազան", dome: "Գմբեթ", narthex: "Գավիթ", belfry: "Զանգակատուն" };
const DRAFT = "⚑ Ճշտել";
/** «9. Կաթողիկոս» → «Կաթողիկոս» (համարը ցանկում է)։ */
const bare = (title: string) => tidyTitle(title.replace(/^\d+\.\s*/u, ""));
const text = (value: string) => <TextWithLists className={prose} text={value} />;
const asks = (items: { q: string; a: string }[], id: string, title = "Հաճախ հարցնում են"): Section[] => items.length ? [{ id, title, name: "Հարցեր", rows: true, body: <Folds items={items} id="faq" /> }] : [];

/** Ուղեցույցի մեկ մասը՝ մեկ քարտ (տեքստ, «Ինչո՞ւ», «Մանրամասն» մասերը)։ */
function blockSection(block: GuideBlock, path: string, draft: boolean, video?: string): Section {
  const more = block.more ? parseGuideMore(block.more) : null;
  return {
    id: block.id, number: block.title.match(/^\d+(?=\.)/u)?.[0], title: bare(block.title), name: bare(block.title).replace(/\s*\(.*\)$/u, ""), when: block.when, share: `${path}#${block.id}`,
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
const unsaid = (block: GuideBlock, slide: Slide): GuideBlock => ending(block.when) === ending(slide.text) ? { ...block, when: undefined } : block;
const blank = (block: GuideBlock): GuideBlock => ({ ...block, text: "", prepare: "", steps: "", prayer: "", why: "", address: "", links: undefined });

/** Մեկ կարգի էջ (օր.՝ «Տնօրհնեք»). նրա պատրաստությունը, ընթացքը, աղոթքը՝ առանձին քարտերով։ */
function pieces(block: GuideBlock, draft: boolean, video?: string): Section[] {
  const empty = blank(block);
  const more = block.more ? parseGuideMore(block.more) : null;
  const main = blockSection({ ...empty, text: block.text, why: block.why, address: block.address, links: block.links }, "", draft, video);
  const part = (id: string, title: string, own: Partial<GuideBlock>): Section[] => Object.values(own)[0] ? [{ id, title, name: title, body: <BlockParts block={{ ...empty, ...own }} bare /> }] : [];
  return [
    { ...main, title: "Ի՞նչ է", name: "Ի՞նչ է", share: undefined },
    ...part("prepare", "Ինչպե՞ս պատրաստվել", { prepare: block.prepare }),
    ...part("steps", "Ընթացքը", { steps: block.steps }),
    ...part("prayer", "Աղոթքը", { prayer: block.prayer }),
    ...(more?.sections ?? []).map((section, index) => ({ id: `more-${index}`, title: tidyTitle(section.title) || "Մանրամասն", name: tidyTitle(section.title) || "Մանրամասն", body: text(section.text) })),
    ...asks(more?.faq ?? [], "questions", "Հարցեր"),
  ];
}

const Lead = ({ value }: { value: string }) => value ? <p className={`v3-lead v3-item paper-card ${prose}`}>{value}</p> : null;

/** Սպասքի էջում 3D դահլիճն է (ունի իր «Կիսվել»-ը՝ ամեն առարկայի համար)։ */
export const hasGallery = (topic: Topic) => Boolean(topic.kind === "guide" && topic.slug === "symbols" && !topic.single && Vessels);

function GuideText({ topic, slide }: { topic: GuideTopic; slide: Slide }) {
  const { blocks, single, draft, videos, slug } = topic;
  const edit = <EditLink to={`/admin/guides/${slug}`} label="Խմբագրել ուղեցույցը" />;
  if (Vessels && hasGallery(topic)) return <>
    {topic.summary ? <p className={`v3-lead ${prose}`}>{topic.summary}</p> : null}
    <Suspense fallback={<div className="v3-gallery-wait" aria-busy="true" />}><Vessels edits={topic.edits} /></Suspense>
    {topic.faq.length ? <Folds items={topic.faq} id="faq" /> : null}
    {edit}
  </>;
  const church = slug === "structure" && !single;
  const only = blocks[0] && unsaid(blocks[0], slide);
  const parts = single && only ? pieces(only, draft, videos[only.id]) : blocks.map((block) => blockSection(block, slide.to, draft, videos[block.id]));
  const sections = [...parts.map((part) => church ? { ...part, name: SHORT[part.id] ?? part.name } : part), ...asks(topic.faq, "faq")];
  if (church && hasStructureStage) return <Structure sections={sections} typesText={blocks.find((block) => block.id === "types")?.text ?? ""} lead={<Lead value={topic.summary} />} after={edit} />;
  return <Columns sections={sections} numbered={!single} after={edit}
    before={<><Lead value={topic.summary} />{topic.situations.map((item) => <SituationSteps key={item.id} item={item} />)}</>} />;
}

/** Խորհուրդ կամ կարգ. իրավիճակի քայլերը, տեքստի մասերը (ամեն բան՝ մեկ անգամ, detail-parts.ts), հարցերը։ */
function DetailText({ topic: { block, more, situations, draft, slug }, slide }: { topic: DetailTopic; slide: Slide }) {
  const empty = blank(unsaid(block, slide));
  const { tag, when } = blockSection(empty, "", draft);
  const parts = detailParts(block, more).map((part, index): Section => ({
    id: part.id, title: part.title, name: part.title, ...(index ? {} : { tag, when }),
    body: "own" in part ? <BlockParts block={{ ...empty, ...part.own }} bare /> : text(part.text),
  }));
  const sources = more.sources.map(sourceName).join("; ");
  return <Columns after={<>{sources ? <p className="v3-source">Աղբյուր. {sources}</p> : null}<EditLink to={`/admin/guides/${slug}`} label="Խմբագրել ուղեցույցը" /></>} before={situations.map((item) => <SituationSteps key={item.id} item={item} />)}
    sections={[...parts, ...asks(more.faq, "detail-faq", "Հարցեր և առարկություններ")]} />;
}

/** «Վարք եկեղեցում»-ի թեմա. ինչ անել (✓), ինչը ճիշտ չէ (✕), հարցեր։ */
function RulesText({ topic: { topic } }: { topic: RulesTopic }) {
  const [rules, myths] = [topic.rules.filter((rule) => rule.kind !== "superstition"), topic.rules.filter((rule) => rule.kind === "superstition")];
  const plain = `${prose} m-0 whitespace-pre-line`;
  const list: Section[] = [];
  if (rules.length) list.push({ id: "do", title: "Ինչ անել", name: "Ինչ անել", rows: true, body: rules.map((rule, index) => <RuleItem key={rule.id} rule={rule} first={index === 0} open={false}
    icon={<span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-[rgb(61_118_80/15%)] text-success" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>}>
    {rule.style === "prayer" ? <PrayerText text={rule.what} /> : <p className={plain}>{rule.what}</p>}
    {rule.why ? <p className={`${plain} rounded-button bg-[rgb(217_181_111/12%)] px-3.5 py-2.5`}><span className="font-semibold text-gold-bright">Ինչու. </span>{rule.why}</p> : null}
    <RuleMore rule={rule} />
    <span className={`text-sm font-semibold ${kindText[rule.kind]}`}>{RULE_KINDS[rule.kind].label}՝ {RULE_KINDS[rule.kind].hint}</span>
  </RuleItem>) });
  if (myths.length) list.push({ id: "myths", title: "Ճիշտ չէ, թեև ասում են", name: "Ճիշտ չէ", rows: true, body: myths.map((rule, index) => <RuleItem key={rule.id} rule={rule} first={index === 0} open={false}
    icon={<span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-[rgb(178_72_63/13%)] text-danger" aria-hidden="true"><X size={12} strokeWidth={3} /></span>}>
    <p className={plain}><span className="font-semibold text-success">Իրականում. </span>{rule.what}</p>
  </RuleItem>) });
  return <Columns sections={[...list, ...asks(topic.faq ?? [], "questions")]} before={<Lead value={topic.summary ?? ""} />} after={<EditTextLink editKey={`etiquette:${topic.slug}`} />} />;
}

/** Իրավիճակ՝ որպես առանձին էջ («Առաջին անգամ եկեղեցում»). քայլերը միշտ բաց են։ */
function SituationText({ topic: { item } }: { topic: SituationTopic }) {
  return <Columns before={<Lead value={item.short} />} after={<EditTextLink editKey={`situation:${item.id}`} />} sections={[
    { id: `when-${item.id}`, title: "Քայլեր", name: "Քայլեր", body: <ol className={`${prose} v3-ol`}>{item.steps.map((step) => <li key={step}>{step}</li>)}</ol> },
    { id: "prepare", title: "Ի՞նչ նախապատրաստել", name: "Ի՞նչ նախապատրաստել", body: <ul className={`${prose} v3-ol`}>{item.prepare.map((thing) => <li key={thing}>{thing}</li>)}</ul> },
    { id: "whom", title: "Ո՞ւմ դիմել", name: "Ո՞ւմ դիմել", body: text(item.whom ?? "") },
    ...asks(item.faq ?? [], "questions", "Հաճախ տրվող հարցեր"),
  ]} />;
}

export function TopicText({ topic, slide }: { topic: Topic; slide: Slide }) {
  return <div className="v3-topic">
    {topic.kind === "guide" ? <GuideText topic={topic} slide={slide} />
      : topic.kind === "detail" ? <DetailText topic={topic} slide={slide} />
        : topic.kind === "rules" ? <RulesText topic={topic} />
          : topic.kind === "situation" ? <SituationText topic={topic} />
            : topic.kind === "calendar" ? <CalendarText topic={topic} /> : null}
  </div>;
}

// Ինչ է անում այս ֆայլը. ընթերցման էջի իսկական տեքստերը՝ մաս-մաս (Section), որոնք երկու սյունակով ցույց է տալիս columns.tsx-ը։
