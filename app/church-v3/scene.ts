import type { ArtId } from "./art";
import { cropOf, focusOf, sizeOf } from "./layout";
import { mix, smooth, wordAt } from "./motion";
import { isPlain } from "./path";
import type { Label, Scene } from "./renderer";
import type { StageState } from "./state";
import { blendCorners, boxCorners, cardOn, moveCorners, type Plane } from "./surface";
import type { Slide, View } from "./types";

/** Համակարգչում կանգնած քարտերը թեթև օրորվում են. որքան (քարտի քայլով)։ */
const SWAY = 0.0135;
/** Նկարի և ապակու նույն բարակ ոսկե եզրը՝ գիշերային և ցերեկային թեմայում (տիրոջ խնդրանք, 2026-12-24)։ */
const RIM = { night: [0.85, 0.71, 0.44], day: [0.6, 0.42, 0.15] } as const;
const rimOf = ({ palette }: StageState) => (palette.night ? RIM.night : RIM.day);

/** Որքան է երևում `index` սլայդի տեքստը և որքան է շեղված. փոխվում է մեկ անգամ՝ միանգամից վերջնականին։ */
export function wordOf(state: StageState, index: number, now: number) {
  const word = state.words.find((item) => item.index === index);
  return word ? wordAt(word, now) : { alpha: 0, y: 0 };
}

/** Մեկ կադրի ամբողջ պատկերը։ */
export function compose(state: StageState, now: number): Scene {
  const { view, from, layout } = state;
  if (!from || state.glide) return part(state, view, 1, 0, now);
  const shift = state.way * layout.rem * 1.5;
  const old = part(state, from, state.gone, (state.gone - 1) * shift, now);
  const fresh = part(state, view, state.come, (1 - state.come) * shift, now);
  return { planes: [...old.planes, ...fresh.planes], glass: [...old.glass, ...fresh.glass], titles: [...old.titles, ...fresh.titles] };
}

/** Մեկ էկրանի պատկերը. `alpha`՝ որքան է երևում, `shift`՝ վերնագրի շեղումը px-ով (անցման պահին)։ */
function part(state: StageState, view: View, alpha: number, shift: number, now: number): Scene {
  const { layout, open } = state;
  if (isPlain(view) || alpha < 0.004) return { planes: [], glass: [], titles: [] };
  if (view.kind !== "deck") {
    const list = view.kind === "list";
    const slide = list ? state.section(view) : state.decks[view.deck][view.index];
    // Թեմայի էջում նկար չկա. ցանկի նկարը մարում է իր տեղում
    return { glass: [], planes: list ? [standing(state, slide, alpha)] : [], titles: [pageTitle(state, slide, view.kind, alpha, shift)] };
  }
  const deck = state.decks[view.deck];
  const planes = ribbon(state, view, now).filter((plane): plane is Plane => plane !== null && plane.alpha > 0.01).reverse();
  // Բաժինը բացելիս սլայդի վերնագիրը մարում է տեքստի հետ, ցանկինը հայտնվում է իր տեղում (դրանք տարբեր չափի են)
  const own = alpha * (1 - smooth(0, 0.3, open));
  const titles = deck.flatMap((slide, index) => {
    const word = wordOf(state, index, now);
    return word.alpha * own > 0.004 ? [deckTitle(state, slide, word.alpha * own, shift + word.y)] : [];
  });
  const next = alpha * smooth(0.8, 1, open); // երբ նկարն արդեն գրեթե իր տեղում է
  if (next > 0.004) titles.push(pageTitle(state, deck[view.index], "list", next, 0));
  const shown = planes.map((plane) => ({ ...plane, alpha: plane.alpha * alpha, corners: moveCorners(plane.corners, 0, (1 - alpha) * layout.card.height * 0.14) }));
  return { planes: shown, titles, glass: plates(state, view, alpha) };
}

/** Ապակիները՝ տեքստի և բաժինների անունների պատուհանի տակ։ Երկուսն էլ նույն երանգի են։ */
function plates(state: StageState, view: View, alpha: number): Scene["glass"] {
  const { layout, palette: { night }, arriving, entering, open, sheet } = state;
  const seen = alpha * smooth(0.1, 0.7, view === arriving ? entering : 1) * (1 - smooth(0, 0.35, open));
  const look = { tint: (night ? [0.08, 0.045, 0.115, 0.5] : [0.985, 0.955, 0.89, 0.58]) as [number, number, number, number], rim: rimOf(state) };
  const glass: Scene["glass"] = [{ box: layout.panel, alpha: seen, ...look }];
  if (sheet > 0.004) glass.push({ box: layout.names, alpha: seen * sheet, ...look });
  return glass;
}

/** Նկարի տեղը ցանկի էջում՝ ըստ ոլորման։ */
const inPlace = ({ layout: { hero }, scroll }: StageState) => moveCorners(boxCorners(hero), 0, -scroll);

/** Ցանկի էջի նկարը՝ եզրից եզր, ներքևում մարող։ */
function standing(state: StageState, slide: Slide, alpha: number): Plane {
  const size = sizeOf(state.layout, 1);
  return { id: `p:${slide.id}`, corners: inPlace(state), size, crop: cropOf(size), focus: [0.5, focusOf(slide.slug).page], bow: 0, fit: 1, color: 1, alpha, lit: 0, radius: 0, shade: 0, fade: 1, rim: rimOf(state) };
}

const label = (state: StageState, id: ArtId, left: number, top: number, alpha: number, y: number): Label => ({ id, left, top: top + y, color: state.ink, alpha, moving: y !== 0 || state.busy });
const deckTitle = (state: StageState, slide: Slide, alpha: number, y: number) => label(state, `d:${slide.id}`, state.layout.words.left, state.layout.words.top, alpha, y);
const pageTitle = (state: StageState, slide: Slide, at: View["kind"], alpha: number, y: number) =>
  label(state, `s:${slide.id}`, state.layout.wide, at === "list" ? state.layout.hero.title - state.scroll : state.layout.read, alpha, y);

/** Գլխավորի սլայդերի ժապավենը. քարտերի ձևն ու տեղը՝ surface.ts։ */
export function ribbon(state: StageState, view: View, now = performance.now()): (Plane | null)[] {
  const { layout, open, palette } = state;
  const spring = state.spring(view.deck);
  // Մուտքի շարժումը՝ միայն այն ժապավենին, որը հիմա գալիս է. առաջին նկարը գալիս է ներքևից, ինչպես հաջորդները
  const enter = view === state.arriving ? state.entering : 1;
  const sway = layout.upright ? 0 : Math.sin(now * 0.0011) * state.floating * (1 - open) * SWAY;
  const stand = inPlace(state);
  const size = sizeOf(layout, open);
  const crop = cropOf(size);
  const middle = cardOn(layout, 0).corners;
  return state.decks[view.deck].map((slide, index) => {
    const away = index - spring.value + 1 - enter + sway;
    const far = Math.abs(away);
    if (far > 2.2) return null;
    const { corners, bow, fit } = cardOn(layout, away);
    const focus = 1 - smooth(0, 1, far);
    const place = focusOf(slide.slug);
    // Բաժինը բացելիս հարևանները մնում են իրենց տեղում և մարում են
    const flat = moveCorners(stand, 0, corners[0][1] - middle[0][1]);
    return {
      id: `p:${slide.id}`,
      corners: blendCorners(corners, flat, open),
      size, crop,
      focus: [mix(place.card, 0.5, open), mix(0.5, place.page, open)],
      bow: bow * (1 - open),
      fit,
      lit: 1 - open,
      radius: layout.panel.round * (1 - open),
      color: mix(0.15, 1, focus),
      alpha: mix(0.7, 1, focus) * smooth(0, 0.35, enter) * mix(1, focus, smooth(0, 0.45, open)),
      shade: (palette.night ? 0.42 : 0.15) * (1 - smooth(0, 0.7, far)) * (1 - open),
      fade: open,
      rim: rimOf(state),
    };
  });
}

// Ինչ է անում այս ֆայլը. վիճակից (state.ts) հաշվում է, թե այս կադրում որ նկարը, ապակին և վերնագիրը որտեղ է։
