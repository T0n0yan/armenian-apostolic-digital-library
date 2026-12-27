import { hashId } from "../utils/hash-id";
import type { Decks, View } from "./types";

export const CHURCH_ROOT = "/church";
const HOME: View = { kind: "deck", deck: "", index: 0 };

/** Հին #-ով հասցեն (օր.՝ /church/rites#matagh) → նոր էջի հասցեն, եթե այդ մասն արդեն առանձին էջ է։ */
export function newAddress(pathname: string, hash: string, decks: Decks) {
  if (!hash) return null;
  const old = `${pathname}#${hashId(hash)}`;
  if (old === "/church/rites#burial") return "/church/remembrance";
  for (const { slug } of decks[""]) for (const slide of decks[slug]) if (slide.alias === old) return slide.to;
  return null;
}

/** Հասցեն → էկրան։ Եթե այդ հասցեն այստեղ չէ՝ null։ */
export function viewFromPath(pathname: string, decks: Decks): View | null {
  const path = pathname.replace(/\/+$/, "");
  if (path === CHURCH_ROOT) return HOME;
  if (path === `${CHURCH_ROOT}/questions`) return { kind: "asks", deck: "", index: 0 };
  const [, when, item] = path.match(/^\/church\/(when)(?:\/([\w-]+))?$/) ?? [];
  if (when) return { kind: "when", deck: "", index: 0, ...(item ? { item } : {}) };
  for (const section of decks[""]) {
    if (section.to === path) return { kind: "list", deck: section.slug, index: 0 };
    const index = decks[section.slug].findIndex((slide) => slide.to === path && !slide.out);
    if (index >= 0) return { kind: "read", deck: section.slug, index };
  }
  return null;
}

export function viewPath(view: View, decks: Decks) {
  if (view.kind === "when") return `${CHURCH_ROOT}/when${view.item ? `/${view.item}` : ""}`;
  if (view.kind === "asks") return `${CHURCH_ROOT}/questions`;
  if (view.kind === "read") return decks[view.deck][view.index].to;
  return view.kind === "list" ? decks[""].find((slide) => slide.slug === view.deck)!.to : CHURCH_ROOT;
}

/** Էջ առանց նկարի (միայն տեքստ)՝ «Ի՞նչ անել, երբ…» և «Հաճախ տրվող հարցեր»։ */
export const isPlain = (view: View) => view.kind === "when" || view.kind === "asks";

export const depth = (view: View) => ({ deck: 0, list: 1, when: 1, asks: 1, read: 2 })[view.kind];
export const sameScreen = (a: View, b: View) => a.kind === b.kind && a.deck === b.deck && (a.kind !== "read" || a.index === b.index);

/** Ինչ է բացվում, երբ սեղմում ես սլայդը՝ բաժնի ցանկը։ */
export const childView = (view: View, decks: Decks): View =>
  ({ kind: "list", deck: decks[""][view.index].slug, index: 0 });

export const sectionIndex = (view: View, decks: Decks) => Math.max(0, decks[""].findIndex((slide) => slide.slug === view.deck));

export const parentView = (view: View): View =>
  view.kind === "read" ? { kind: "list", deck: view.deck, index: view.index } : HOME;

/** Հաջորդ էջը. բաժնի վերջինից հետո՝ հաջորդ բաժնի առաջինը (դուրս տանող հղումները բաց են թողնվում)։ */
export function nextRead(view: View, decks: Decks): View {
  const order = sectionIndex(view, decks);
  for (let turn = 0; turn <= decks[""].length; turn++) {
    const deck = decks[""][(order + turn) % decks[""].length].slug;
    const index = decks[deck].findIndex((slide, at) => !slide.out && (turn > 0 || at > view.index));
    if (index >= 0) return { kind: "read", deck, index };
  }
  return view;
}

/** Նախորդ էջը. բաժնի առաջինից առաջ՝ նախորդ բաժնի վերջինը։ */
export function prevRead(view: View, decks: Decks): View {
  const [order, count] = [sectionIndex(view, decks), decks[""].length];
  for (let turn = 0; turn <= count; turn++) {
    const deck = decks[""][(order - turn + count * 2) % count].slug;
    const index = decks[deck].reduce((found, slide, at) => (!slide.out && (turn > 0 || at < view.index) ? at : found), -1);
    if (index >= 0) return { kind: "read", deck, index };
  }
  return view;
}

/** Ո՞ր սլայդի վրա կանգնել, երբ վերադառնում ես. այն, որից դուրս ես եկել։ */
export function arrivalIndex(from: View, to: View, saved: Record<string, number>, decks: Decks) {
  if (to.kind === "read") return to.index;
  if (from.kind === "read" && from.deck === to.deck) return from.index;
  if (!to.deck && from.deck) return sectionIndex(from, decks);
  return depth(to) > depth(from) ? 0 : (saved[to.deck] ?? 0);
}

// Ինչ է անում այս ֆայլը. նոր դիզայնի հասցեները (նույնն են, ինչ առաջ՝ /church…) և «ուր գնալ» կանոնները (ներս, հետ, հաջորդը)։
