import { listOverrides } from "../data/calendar.server";
import { CHURCH_SECTIONS } from "../data/church-sections";
import { loadTextEdits } from "../data/content-edits.server";
import { ETIQUETTE_TOPICS, etiquetteTopic, POPULAR_QUESTIONS } from "../data/etiquette";
import { getGuide, listGuides } from "../data/guides.server";
import { listLinkedQuestions } from "../data/linked-questions.server";
import { listChurchAudio } from "../data/liturgy-text.server";
import { remember } from "../data/memory-cache.server";
import { listQuestions } from "../data/questions.server";
import { SITUATIONS, type Situation } from "../data/situations";
import { fastPeriods, getTodayAndNext, todayLine, yearFeasts } from "../utils/church-calendar";
import { applyTextEdit, applyTextEdits, type TextEdits } from "../utils/content-edits";
import { parseGuideMore } from "../utils/guide-more";
import { isGuideSlug, type Guide, type GuideBlock } from "../utils/guides";
import { yerevanDay } from "../utils/liturgy";
import { buildDecks, buildMoments, pageAddress } from "./decks.server";
import type { Ask, CalendarTopic, Extras, OpenSituation, Topic } from "./types";

const clean = (text: string) => text.replace(/\s*⚑\s*Ճշտել\.?/g, "").trim();
/** Բաժնում արտաքին հղում չկա (տիրոջ որոշում, 2026-12-23). մնում են միայն մեր կայքի էջերը։ */
const ownLinks = <T extends { links?: GuideBlock["links"] }>(item: T): T => ({ ...item, links: item.links?.filter((link) => link.url.startsWith("/")) });
const open = ({ check: _check, aliases: _aliases, questions: _questions, reviewed: _reviewed, ...item }: Situation): OpenSituation => item;
const files = async (db: D1Database, prefix: string) => {
  const media = await listChurchAudio(db, prefix).catch(() => new Map<string, { url: string }>());
  return Object.fromEntries([...media].map(([id, file]) => [id.slice(prefix.length), file.url]));
};

/**
 * Հարցեր, որոնց պատասխանը կա իրենց թեմայի էջում. բաժնի ցանկի տակ չեն կրկնվում (տիրոջ որոշում, 2026-12-26)։
 * «Բոլոր հարցերը» էջում (/church/questions) կան բոլորը։
 */
const TOLD = new Set([12, 13, 15, 17, 19, 21, 23, 28, 29, 30]);

/** Այն, ինչ պետք է բոլոր էկրաններին. սլայդերը, «Ի՞նչ անել, երբ…»-ը, այսօրը, բաժինների հարցերը։ */
export async function loadFrame(db: D1Database) {
  const day = yerevanDay();
  const [edits, guides, questions, ...overrides] = await Promise.all([
    loadTextEdits(db, "section:", "situation:", "etiquette:"),
    remember(db, "church-guides", 60_000, () => listGuides(db)).catch(() => [] as Guide[]),
    remember(db, "church-questions", 60_000, () => listQuestions(db)).catch(() => []),
    // Այս և հաջորդ տարվա ուղղումները՝ նույնը, ինչ օրացույցն է ցույց տալիս («Հաջորդը»-ն էլ համընկնում է)
    ...[0, 1].map((shift) => Number(day.slice(0, 4)) + shift).map((year) => remember(db, `calendar-${year}`, 600_000, () => listOverrides(db, year)).catch(() => [])),
  ]);
  const sections = applyTextEdits(CHURCH_SECTIONS, edits, "section:", (item) => item.key);
  const decks = buildDecks(sections, guides);
  const asks: Extras["asks"] = {};
  for (const section of sections) {
    const home = guides.find((guide) => guide.kind === "guide" && section.home === `/church/${guide.slug}`);
    asks[section.key] = [
      ...(home?.body.faq ?? []).map((item, index): Ask => ({ id: `faq-${index}`, q: item.q, a: item.a })),
      ...(section.key === "conduct" ? popular(edits) : []),
      ...section.topics.flatMap((topic) => questions.filter((item) => item.topic === topic && !TOLD.has(item.id))).map((item): Ask => ({ id: `ask-${item.id}`, q: item.question, a: clean(item.answer), to: `/church/questions#q-${item.id}` })),
    ];
  }
  const extras: Extras = { today: getTodayAndNext(day, overrides.flat()), asks };
  return { decks, extras, moments: buildMoments(applyTextEdits(SITUATIONS, edits, "situation:", (item) => item.id), decks) };
}

/** «Վարք եկեղեցում»-ի հաճախ տրվող հարցերը. պատասխանը կանոնի տեքստն է՝ տիրոջ խմբագրումներով (նույնը, ինչ թեմայի էջում)։ */
const popular = (edits: TextEdits): Ask[] => POPULAR_QUESTIONS.flatMap(([q, slug, id]) => {
  const rule = applyTextEdits(ETIQUETTE_TOPICS, edits, "etiquette:", (topic) => topic.slug).find((topic) => topic.slug === slug)?.rules.find((item) => item.id === id);
  return rule ? [{ id: `rule-${id}`, q, a: rule.what, to: `/church/etiquette/${slug}#${id}` }] : [];
});

async function calendar(db: D1Database, asked: number): Promise<CalendarTopic> {
  const today = yerevanDay();
  const year = Number.isInteger(asked) && asked >= 2000 && asked <= 2100 ? asked : Number(today.slice(0, 4));
  const overrides = await listOverrides(db, year);
  const feasts = yearFeasts(year, overrides);
  const current = today.startsWith(`${year}-`);
  const { day, fast } = todayLine(today, current ? overrides : []);
  return { kind: "calendar", about: "Հայ Առաքելական Եկեղեցու տոները և պահքի օրերը՝ ամիս առ ամիս, Զատկից հաշվարկված։", year, today: { day, fast }, feasts, periods: fastPeriods(year), free: overrides.filter((item) => item.hide && item.kind === "fast").map((item) => item.day) };
}

/** Մեկ էջի պարունակությունը՝ հասցեով։ Սևագիրը կամ չեղած էջը՝ null։ */
export async function loadTopic(db: D1Database, address: string): Promise<Topic | null> {
  const url = URL.parse(address, "https://library.invalid");
  if (!url) return null;
  const { pathname: path, searchParams } = url;
  if (path === "/church/calendar") return calendar(db, Number(searchParams.get("year")));
  if (path === "/church/questions") {
    const questions = (await listQuestions(db)).map(ownLinks);
    const [videos, linked] = await Promise.all([files(db, "qvideo-"), listLinkedQuestions(db, questions.map((item) => item.question)).catch(() => [])]);
    // Խմբերը՝ 6 բաժնով (նույնը, ինչ բաժինների էջերում)
    const groups = CHURCH_SECTIONS.filter((section) => section.topics.length).map(({ key, title, topics }) => ({ key, title, topics }));
    return { kind: "asks", about: "Կարճ պատասխաններ հավատքի, խորհուրդների, Պատարագի, պահքի և ննջեցյալների մասին հաճախ տրվող հարցերին։", questions, videos, groups, linked };
  }
  const [, section, page] = path.match(/^\/church\/([\w-]+)(?:\/([\w-]+))?$/) ?? [];
  if (!section) return null;
  const situations = async () => applyTextEdits(SITUATIONS, await loadTextEdits(db, "situation:"), "situation:", (item) => item.id).map(open);

  if (section === "etiquette") {
    const topic = page ? etiquetteTopic(page) : null;
    if (topic && topic.status !== "soon") {
      const key = `etiquette:${topic.slug}`;
      const { sources: _sources, ...edited } = applyTextEdit(topic, (await loadTextEdits(db, key))[key]);
      return { kind: "rules", about: edited.summary ?? edited.description, topic: { ...edited, rules: edited.rules.map(({ sources: _own, ...rule }) => rule) } };
    }
    const item = (await situations()).find((one) => one.home && pageAddress(one.home) === path);
    return item ? { kind: "situation", about: item.short, item } : null;
  }

  if (!isGuideSlug(section)) return null;
  const guide = await getGuide(db, section);
  if (guide?.kind !== "guide" || guide.status === "draft") return null;
  const draft = guide.status !== "published";
  const here = (await situations()).filter((item) => item.home?.startsWith(`${path}#`));
  const blocks = guide.body.blocks.map(ownLinks);
  const block = page ? blocks.find((item) => item.id === page) : undefined;
  if (page && !block) return null;
  if (block?.more) return { kind: "detail", slug: guide.slug, about: block.text.split("\n")[0].slice(0, 200), draft, block: { ...block, more: undefined }, more: parseGuideMore(block.more), situations: here };
  const mine = block ? (await situations()).filter((item) => item.id === block.id) : here;
  return {
    kind: "guide", slug: guide.slug, about: block ? block.text.split("\n")[0].slice(0, 200) : guide.summary || guide.description, summary: block ? "" : guide.summary,
    draft, single: Boolean(block), blocks: block ? [block] : blocks, faq: block ? [] : guide.body.faq,
    videos: await files(db, `gvideo-${guide.slug}--`), situations: mine, edits: guide.slug === "symbols" ? await loadTextEdits(db, "vessel:") : {},
  };
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի նոր դիզայնի համար բազայից բերում է ընդհանուր մասերը (loadFrame) և մեկ էջի տեքստը (loadTopic)։
