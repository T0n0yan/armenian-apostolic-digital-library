// Ընթերցման էջի պարունակությունը՝ ըստ տեսակի (ուղեցույց, խորհուրդ, վարքի կանոններ, իրավիճակ)։
import { Check, ChevronDown, Pencil, X } from "lucide-react";
import { lazy, Suspense, type ComponentType, type ReactNode } from "react";
import { Link, useRouteLoaderData } from "react-router";
import { SituationSteps } from "../components/church/situation-steps";
import { EditTextLink } from "../components/edit-text-link";
import { divider, kindText, PrayerText, RuleItem, RuleLinks, RuleMore } from "../components/etiquette-rule";
import { hasFlags, SourceNote } from "../components/etiquette-ui";
import { BlockChips, BlockParts } from "../components/guide-parts";
import { ShareButton } from "../components/share-button";
import { TextWithLists } from "../components/text-with-lists";
import { RULE_KINDS } from "../data/etiquette-types";
import type { GuideBlock } from "../utils/guides";
import { parseGuideMore } from "../utils/guide-more";
import type { TextEdits } from "../utils/content-edits";
import { onSummaryClick } from "../utils/smooth-details";
import { CalendarText } from "./calendar";
import type { DetailTopic, GuideTopic, RulesTopic, SituationTopic, Topic } from "./types";

const prose = "reading-body text-ink";
const share = "inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-gold-bright hover:bg-[rgb(217_181_111/12%)]";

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

const Part = ({ title, id, children }: { title?: ReactNode; id?: string; children: ReactNode }) => <section id={id} data-find-group>{title ? <h3>{title}</h3> : null}{children}</section>;

/** Ուղեցույցի մեկ մասը. վերնագիր, պիտակներ, տեքստ, «Մանրամասն» մասերը, «Կիսվել»։ */
function BlockSection({ block, path, draft, single, video }: { block: GuideBlock; path: string; draft: boolean; single: boolean; video?: string }) {
  const more = block.more ? parseGuideMore(block.more) : null;
  return <Part id={block.id} title={single ? null : block.title}>
    <BlockChips block={block} draft={draft} />
    <BlockParts block={block} video={video} />
    {more?.sections.map((section, index) => <div key={index} className="v3-more">{section.title ? <h4>{section.title}</h4> : null}<TextWithLists className={prose} text={section.text} /></div>)}
    {more?.faq.length ? <Folds items={more.faq} /> : null}
    {single ? null : <ShareButton className={share} pageUrl={`${path}#${block.id}`} label exact />}
  </Part>;
}

/** Սպասքի էջում 3D դահլիճն է (ունի իր «Կիսվել»-ը՝ ամեն առարկայի համար)։ */
const galleryOf = (topic: Topic) => topic.kind === "guide" && topic.slug === "symbols" && !topic.single ? Vessels : null;

function GuideText({ topic, path }: { topic: GuideTopic; path: string }) {
  const gallery = galleryOf(topic);
  return <>
    {topic.summary ? <p className={`v3-lead ${prose}`}>{topic.summary}</p> : null}
    {topic.situations.map((item) => <SituationSteps key={item.id} item={item} />)}
    {gallery ? <Suspense fallback={<div className="v3-gallery-wait" aria-busy="true" />}>{<Gallery of={gallery} edits={topic.edits} />}</Suspense>
      : topic.blocks.map((block) => <BlockSection key={block.id} block={block} path={path} draft={topic.draft} single={topic.single} video={topic.videos[block.id]} />)}
    {topic.faq.length ? <Part title="Հաճախ հարցնում են"><Folds items={topic.faq} id="faq" /></Part> : null}
    <EditLink to={`/admin/guides/${topic.slug}`} label="Խմբագրել ուղեցույցը" />
  </>;
}
const Gallery = ({ of: View, edits }: { of: NonNullable<typeof Vessels>; edits: TextEdits }) => <View edits={edits} />;

/** Խորհուրդ. իրավիճակի քայլերը, համառոտ մասը, մանրամասն տեքստը, հարցերը։ */
function DetailText({ topic }: { topic: DetailTopic }) {
  const { block, more } = topic;
  return <>
    <BlockChips block={block} draft={topic.draft} />
    {topic.situations.map((item) => <SituationSteps key={item.id} item={item} />)}
    <Part title="Համառոտ"><BlockParts block={block} /></Part>
    {more.sections.map((section, index) => <Part key={index} title={section.title}><TextWithLists className={prose} text={section.text} /></Part>)}
    {more.faq.length ? <Part title="Հարցեր և առարկություններ" id="detail-faq"><Folds items={more.faq} /></Part> : null}
    <EditLink to={`/admin/guides/${topic.slug}`} label="Խմբագրել ուղեցույցը" />
  </>;
}

/** «Վարք եկեղեցում»-ի թեմա. ինչ անել (✓), ինչը ճիշտ չէ (✕), հարցեր։ */
function RulesText({ topic: { topic, links } }: { topic: RulesTopic }) {
  const rights = (useRouteLoaderData("root") as { adminPermissions?: string[] } | undefined)?.adminPermissions;
  const canEdit = Boolean(rights?.includes("layout"));
  const linksFor = (id: string) => links.filter((link) => link.ruleId === id);
  const [rules, myths] = [topic.rules.filter((rule) => rule.kind !== "superstition"), topic.rules.filter((rule) => rule.kind === "superstition")];
  const plain = `${prose} m-0 whitespace-pre-line`;
  return <>
    {topic.summary ? <p className={`v3-lead ${prose}`}>{topic.summary}</p> : null}
    {rules.length ? <Part title="Ինչ անել">
      <div className="paper-panel overflow-hidden rounded-card">{rules.map((rule, index) => <RuleItem key={rule.id} rule={rule} first={index === 0} open={false}
        icon={<span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-[rgb(61_118_80/15%)] text-success" aria-hidden="true"><Check size={13} strokeWidth={3} /></span>}>
        {rule.style === "prayer" ? <PrayerText text={rule.what} /> : <p className={plain}>{rule.what}</p>}
        {rule.why ? <p className={`${plain} rounded-button bg-[rgb(217_181_111/12%)] px-3.5 py-2.5`}><span className="font-semibold text-gold-bright">Ինչու. </span>{rule.why}</p> : null}
        <RuleMore rule={rule} />
        <RuleLinks topic={topic.slug} ruleId={rule.id} links={linksFor(rule.id)} canEdit={canEdit} />
        <span className={`text-sm font-semibold ${kindText[rule.kind]}`}>{RULE_KINDS[rule.kind].label}՝ {RULE_KINDS[rule.kind].hint}</span>
      </RuleItem>)}</div>
    </Part> : null}
    {myths.length ? <Part title="Ճիշտ չէ, թեև ասում են">
      <div className="paper-panel overflow-hidden rounded-card">{myths.map((rule, index) => <RuleItem key={rule.id} rule={rule} first={index === 0} open={false}
        icon={<span className="grid size-[22px] shrink-0 place-items-center rounded-full bg-[rgb(178_72_63/13%)] text-danger" aria-hidden="true"><X size={12} strokeWidth={3} /></span>}>
        <p className={plain}><span className="font-semibold text-success">Իրականում. </span>{rule.what}</p>
        <RuleLinks topic={topic.slug} ruleId={rule.id} links={linksFor(rule.id)} canEdit={canEdit} />
      </RuleItem>)}</div>
    </Part> : null}
    {topic.faq?.length ? <Part title="Հաճախ հարցնում են"><Folds items={topic.faq} id="faq" /></Part> : null}
    <EditTextLink editKey={`etiquette:${topic.slug}`} />
  </>;
}

/** Իրավիճակ՝ որպես առանձին էջ («Առաջին անգամ եկեղեցում»). քայլերը միշտ բաց են։ */
function SituationText({ topic: { item } }: { topic: SituationTopic }) {
  return <>
    <p className={`v3-lead ${prose}`}>{item.short}</p>
    <SituationSteps item={item} standalone />
    {item.faq?.length ? <Part title="Հաճախ տրվող հարցեր"><Folds items={item.faq} id="faq" /></Part> : null}
  </>;
}

export function TopicText({ topic, path }: { topic: Topic; path: string }) {
  return <div className="v3-topic">
    {topic.kind === "guide" ? <GuideText topic={topic} path={path} />
      : topic.kind === "detail" ? <DetailText topic={topic} />
        : topic.kind === "rules" ? <RulesText topic={topic} />
          : topic.kind === "situation" ? <SituationText topic={topic} />
            : topic.kind === "calendar" ? <CalendarText topic={topic} /> : null}
    {galleryOf(topic) ? null : <ShareButton className={`${share} v3-share`} pageUrl={path} label exact />}
    <SourceNote sources={topic.kind === "detail" ? topic.more.sources : []} flagged={("draft" in topic && topic.draft) || hasFlags(topic)} />
  </div>;
}

// Ինչ է անում այս ֆայլը. ընթերցման էջի իսկական տեքստերը. մասերը կայքի հին բաղադրիչներն են (BlockParts, RuleItem, SituationSteps)։
