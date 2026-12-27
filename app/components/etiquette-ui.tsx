import { BookOpen, BookText, CalendarDays, Church, CircleHelp, Clock, Compass, Cross, DoorOpen, Shirt, Flame, Flower2, HandHeart, Home, Leaf, Library, Music, ScrollText, Sparkles, Users, Wine, type LucideIcon } from "lucide-react";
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

/** Աղբյուրի անունը՝ առանց հղման և վերջակետի («… — https://…», «…»։)։ */
export const sourceName = (text: string) => text.split(/\s+—\s+(?=https?:\/\/)/u)[0].replace(/[։.]\s*$/u, "");

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի ընդհանուր մասերը (պատկերակներ, պիտակ, աղբյուրի անունը). կանչում են app/church-v3-ի էջերը։
