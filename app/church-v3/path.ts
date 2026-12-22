import type { Decks, View } from "./types";

export const V3_ROOT = "/church/v3";

/** Հասցեն → էկրան։ Սխալ հասցեի դեպքում՝ null (404)։ */
export function viewFromPath(rest: string | undefined, decks: Decks): View | null {
  const [section, page, extra] = (rest ?? "").split("/").filter(Boolean);
  if (extra) return null;
  if (!section) return { kind: "deck", deck: "", index: 0 };
  if (section === "when") return page ? null : { kind: "when", deck: "", index: 0 };
  if (!decks[""].some((slide) => slide.slug === section)) return null;
  if (!page) return { kind: "list", deck: section, index: 0 };
  const index = decks[section].findIndex((slide) => slide.slug === page);
  return index < 0 ? null : { kind: "read", deck: section, index };
}

export function viewPath(view: View, decks: Decks) {
  if (view.kind === "when") return `${V3_ROOT}/when`;
  if (!view.deck) return V3_ROOT;
  return view.kind === "list" ? `${V3_ROOT}/${view.deck}` : `${V3_ROOT}/${view.deck}/${decks[view.deck][view.index].slug}`;
}

export const depth = (view: View) => ({ deck: 0, list: 1, when: 1, read: 2 })[view.kind];
export const sameScreen = (a: View, b: View) => a.kind === b.kind && a.deck === b.deck && (a.kind !== "read" || a.index === b.index);

/** Ինչ է բացվում, երբ սեղմում ես սլայդը՝ բաժնի ցանկը։ */
export const childView = (view: View, decks: Decks): View =>
  ({ kind: "list", deck: decks[""][view.index].slug, index: 0 });

export const sectionIndex = (view: View, decks: Decks) => Math.max(0, decks[""].findIndex((slide) => slide.slug === view.deck));

export const parentView = (view: View): View =>
  view.kind === "read" ? { kind: "list", deck: view.deck, index: view.index } : { kind: "deck", deck: "", index: 0 };

/** Հաջորդ էջը. բաժնի վերջինից հետո՝ հաջորդ բաժնի առաջինը։ */
export function nextRead(view: View, decks: Decks): View {
  if (view.index + 1 < decks[view.deck].length) return { ...view, index: view.index + 1 };
  const order = decks[""].findIndex((slide) => slide.slug === view.deck);
  return { kind: "read", deck: decks[""][(order + 1) % decks[""].length].slug, index: 0 };
}

/** Ո՞ր սլայդի վրա կանգնել, երբ վերադառնում ես. այն, որից դուրս ես եկել։ */
export function arrivalIndex(from: View, to: View, saved: Record<string, number>, decks: Decks) {
  if (to.kind === "read") return to.index;
  if (from.kind === "read" && from.deck === to.deck) return from.index;
  if (!to.deck && from.deck) return Math.max(0, decks[""].findIndex((slide) => slide.slug === from.deck));
  return depth(to) > depth(from) ? 0 : (saved[to.deck] ?? 0);
}

// Ինչ է անում այս ֆայլը. v3-ի հասցեները և «ուր գնալ» կանոնները (ներս, հետ, հաջորդը)։
