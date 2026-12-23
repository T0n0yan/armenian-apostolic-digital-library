import { BookOpen, BookText, CalendarDays, Church, CircleHelp, Clock, Compass, Cross, DoorOpen, Shirt, Flame, Flower2, Gift, HandHeart, Home, Leaf, Library, Music, ScrollText, ShieldQuestion, Sparkles, Users, Wine, type LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { RULE_KINDS, type RuleKind } from "../data/etiquette";

/** Կանոն / Ավանդույթ / Սնահավատություն պիտակը։ */
export function KindBadge({ kind }: { kind: RuleKind }) {
  return <span className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-sm font-bold ${RULE_KINDS[kind].className}`}>{RULE_KINDS[kind].label}</span>;
}

/** Ամեն բաժնի պատկերակը (ճանապարհի կանգառները)։ */
export const TOPIC_ICONS: Record<string, LucideIcon> = {
  entrance: DoorOpen,
  appearance: Shirt,
  candles: Flame,
  liturgy: Music,
  holy: Sparkles,
  clergy: HandHeart,
  communion: Wine,
  offering: Gift,
  special: ShieldQuestion,
  home: Home,
};

export function TopicIcon({ slug, size = 22 }: { slug: string; size?: number }) {
  const Icon = TOPIC_ICONS[slug] ?? Sparkles;
  return <Icon aria-hidden="true" size={size} strokeWidth={1.7} />;
}

/** Խմբավորված ցուցակի քարտը և խմբի վերնագիրը (բաց, կոկիկ ոճ)։ */
export const card = "paper-panel rounded-card";
export const groupTitle = "m-0 px-1 text-sm font-semibold tracking-normal text-gold";

/** «Կարգեր և վարքեր»-ի ենթաբաժինների պատկերակները (ուղեցույցի `icon` դաշտը)։ */
export const CHURCH_ICONS: Record<string, LucideIcon> = {
  church: Church, sparkles: Sparkles, flower: Flower2, wine: Wine, clock: Clock, question: CircleHelp, book: BookText, music: Music,
  cross: Cross, leaf: Leaf, calendar: CalendarDays, compass: Compass, scroll: ScrollText, hand: HandHeart, "book-open": BookOpen, library: Library, people: Users,
};

export function ChurchIcon({ icon, size = 20 }: { icon: string; size?: number }) {
  const Icon = CHURCH_ICONS[icon] ?? BookOpen;
  return <Icon aria-hidden="true" size={size} strokeWidth={1.7} />;
}

/** Աղբյուրի տող. «— https://…» մասը դառնում է հղում (տերը ստուգում է աղբյուրը, 2026-12-15)։ */
export function SourceText({ text }: { text: string }) {
  const [label, url] = text.split(/\s+—\s+(?=https?:\/\/)/u);
  if (!url) return <>{text}</>;
  return <a className="text-gold-bright underline-offset-2 hover:underline" href={url} target="_blank" rel="noreferrer">{label}</a>;
}

/** Տեքստում ստուգման սպասող տեղ կա՞ («⚑ Ճշտել»)։ `check`-ը ներքին նշում է, էջում չի երևում։ */
export const hasFlags = (value: unknown) => /⚑/u.test(JSON.stringify(value, (key, part) => key === "check" ? undefined : part) ?? "");

/** «Կարգեր և վարքեր»-ի բոլոր էջերի միակ ներքևի տողը (մեկ տեքստ ամենուր, 2026-12-21)։ Աղբյուրները՝ միայն Յոթ խորհուրդների էջերում (տիրոջ որոշում, 2026-12-19)։ */
export function SourceNote({ sources = [], flagged = false }: { sources?: string[]; /** Էջում «⚑ Ճշտել» նշան կա. միայն այդ դեպքում ենք բացատրում այն։ */ flagged?: boolean }) {
  return (
    <footer className="mx-auto mt-7 grid max-w-[560px] gap-1.5 text-center text-sm leading-relaxed text-muted">
      {sources.length ? <p className="m-0"><span className="font-semibold">Աղբյուր. </span>{sources.map((source, index) => <span key={source}>{index ? "; " : ""}<SourceText text={source} /></span>)}</p> : null}
      <p className="m-0">Տեքստը կազմված է Հայ Առաքելական Եկեղեցու գրքերի հիման վրա։ {flagged ? "Դեռ չստուգված տեղերը նշված են «⚑ Ճշտել» նշանով։ " : ""}Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։ Հարց ունե՞ք՝ <Link className="text-gold-bright" to="/kap">գրեք մեզ</Link>։</p>
    </footer>
  );
}

// Ինչ է անում այս ֆայլը. «Վարք եկեղեցում» էջերի ընդհանուր մասերը (քարտ, վերնագիր, աղբյուրներ՝ սեղմվող հղումով). կանչում են app/church-v3-ի էջերը։
