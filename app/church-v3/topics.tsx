// Ընթերցման էջի պարունակությունը՝ ըստ տեսակի (ուղեցույց, խորհուրդ, վարքի կանոններ, իրավիճակ)։
import { Check, Pencil, X } from "lucide-react";
import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { Link, useRouteLoaderData } from "react-router";
import { AnswerExtras } from "../components/answer-extras";
import { EditTextLink } from "../components/edit-text-link";
import { kindText, PrayerText, RuleItem, RuleMore } from "../components/etiquette-rule";
import { sourceName } from "../components/etiquette-ui";
import { BlockParts } from "../components/guide-parts";
import { RULE_KINDS } from "../data/etiquette-types";
import type { TextEdits } from "../utils/content-edits";
import { CalendarText } from "./calendar";
import { Columns } from "./columns";
import { detailParts } from "./detail-parts";
import { isShort, type Section } from "./groups";
import { asks, blank, blockSection, Folds, pieces, situationParts, situationSection, text, unsaid } from "./sections";
import { prose, Prose, Verses } from "./prose";
import { hasStructureStage, Structure } from "./structure";
import { Tabs } from "./tabs";
import type { DetailTopic, GuideTopic, RulesTopic, SituationTopic, Slide, Topic } from "./types";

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

/** Եկեղեցու մասերի կարճ անունները՝ շարքում և 3D մոդելի վրա։ */
const SHORT: Record<string, string> = { types: "Տեսակները", altar: "Ավագ խորան", bema: "Բեմ", curtain: "Վարագույր", dask: "Դաս", atyan: "Ատյան", nave: "Նավ", sacristy: "Ավանդատուն", font: "Ավազան", dome: "Գմբեթ", narthex: "Գավիթ", belfry: "Զանգակատուն" };

/** Կարճ էջում տեքստերը բաց են՝ մեկը մյուսի տակ, երկարում՝ երեք բաժնով (groups.ts)։ */
function Body({ lead, sections, numbered, after }: { /** Էջի ընդհանուր բացատրությունը. կարճ էջում վերևի քարտն է, երկարում՝ առաջին տողը, որ վերնագրերը ներքև չգնան։ */ lead?: string; sections: Section[]; numbered?: boolean; after?: ReactNode }) {
  if (isShort(sections)) return <Columns sections={sections} numbered={numbered} few before={<Lead value={lead ?? ""} />} after={after} />;
  return <Tabs sections={lead ? [{ id: "about", title: "Ընդհանուր", name: "Ընդհանուր", body: text(lead) }, ...sections] : sections} after={after} />;
}

/** Կարճ էջի ներածությունը։ */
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
  if (church && hasStructureStage) return <Structure sections={sections} typesText={blocks.find((block) => block.id === "types")?.text ?? ""} summary={topic.summary} after={edit} />;
  return <Body sections={[...topic.situations.map(situationSection), ...sections]} numbered={!single} after={edit} lead={topic.summary} />;
}

/** Խորհուրդ կամ կարգ. իրավիճակի քայլերը, տեքստի մասերը (ամեն բան՝ մեկ անգամ, detail-parts.ts), հարցերը։ */
function DetailText({ topic: { block, more, situations, draft, slug }, slide }: { topic: DetailTopic; slide: Slide }) {
  const empty = blank(unsaid(block, slide));
  const { tag, when } = blockSection(empty, "", draft);
  const parts = detailParts(block, more).map((part, index): Section => ({
    id: part.id, title: part.title, name: part.title, group: part.group, ...(index ? {} : { tag, when, first: true }),
    body: "own" in part ? <BlockParts block={{ ...empty, ...part.own }} bare /> : part.verse ? <Verses text={part.text} /> : <><Prose text={part.text} />{part.links ? <AnswerExtras links={block.links} /> : null}</>,
  }));
  return <Body after={<EditLink to={`/admin/guides/${slug}`} label="Խմբագրել ուղեցույցը" />}
    sections={[...situations.map(situationSection), ...parts, ...asks(more.faq, "detail-faq", "Հարցեր և առարկություններ")]} />;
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
  return <Body sections={[...list, ...asks(topic.faq ?? [], "questions")]} lead={topic.summary} after={<EditTextLink editKey={`etiquette:${topic.slug}`} />} />;
}

/** Իրավիճակ՝ որպես առանձին էջ («Առաջին անգամ եկեղեցում»). քայլերը միշտ բաց են։ */
function SituationText({ topic: { item } }: { topic: SituationTopic }) {
  return <Body lead={item.short} after={<EditTextLink editKey={`situation:${item.id}`} />}
    sections={[...situationParts(item).map((part): Section => ({ ...part, name: part.title, group: "do" })), ...asks(item.faq ?? [], "questions", "Հաճախ տրվող հարցեր")]} />;
}

/** Խորհրդի կամ կարգի տեքստի աղբյուրը. երևում է էջի վերջի տողի մեջտեղում (ending.tsx)։ */
export const sourceOf = (topic: Topic) => topic.kind === "detail" ? topic.more.sources.map(sourceName).join("; ") : "";

export function TopicText({ topic, slide }: { topic: Topic; slide: Slide }) {
  return <div className="v3-topic">
    {topic.kind === "guide" ? <GuideText topic={topic} slide={slide} />
      : topic.kind === "detail" ? <DetailText topic={topic} slide={slide} />
        : topic.kind === "rules" ? <RulesText topic={topic} />
          : topic.kind === "situation" ? <SituationText topic={topic} />
            : topic.kind === "calendar" ? <CalendarText topic={topic} /> : null}
  </div>;
}

// Ինչ է անում այս ֆայլը. ընթերցման էջի իսկական տեքստերը՝ մաս-մաս (Section), որոնք ցույց է տալիս columns.tsx-ը (կարճ էջ) կամ tabs.tsx-ը (երկար էջ)։ Մասերը պատրաստում է sections.tsx-ը։
