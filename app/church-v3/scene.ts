import type { ArtId } from "./art";
import { frameOf, phonePose, RADIUS, titlePlace, titleStyle, type Pose } from "./layout";
import type { Plane } from "./matrix";
import { clamp, mix, smooth, wordAt } from "./motion";
import { isPlain } from "./path";
import type { Label, Scene } from "./renderer";
import type { StageState } from "./state";
import type { Slide, View } from "./types";

export function blend(a: Pose, b: Pose, t: number): Pose {
  return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), z: mix(a.z, b.z, t), rx: mix(a.rx, b.rx, t), ry: mix(a.ry, b.ry, t), rz: mix(a.rz, b.rz, t), bend: mix(a.bend, b.bend, t), scale: mix(a.scale, b.scale, t) };
}

type Tall = (id: ArtId) => number | null;

/** Որքան է երևում `index` սլայդի տեքստը և որքան է շեղված. փոխվում է մեկ անգամ՝ միանգամից վերջնականին։ */
export function wordOf(state: StageState, index: number, now: number) {
  const word = state.words.find((item) => item.index === index);
  return word ? wordAt(word, now) : { alpha: 0, y: 0 };
}

/** Մեկ կադրի ամբողջ պատկերը։ `tall`՝ վերնագրի բարձրությունը (renderer.ts)։ */
export function compose(state: StageState, tall: Tall, now: number): Scene {
  const { view, from, layout } = state;
  if (!from || state.glide) return part(state, tall, view, 1, 0, now);
  const shift = state.way * layout.rem * 1.5;
  const old = part(state, tall, from, state.gone, (state.gone - 1) * shift, now);
  const fresh = part(state, tall, view, state.come, (1 - state.come) * shift, now);
  let planes = [...old.planes, ...fresh.planes];
  if (state.small) planes = [standing(state, state.decks[view.deck][view.index], 1, blend(layout.stand, state.small, state.rise))];
  else if (state.shared) {
    const [read, list] = view.kind === "read" ? [view, from] : [from, view];
    planes = pair(state, state.decks[read.deck][read.index], state.section(list));
  }
  return { planes, glass: [...old.glass, ...fresh.glass], titles: [...old.titles, ...fresh.titles] };
}

/** Մեկ էկրանի պատկերը. `alpha`՝ որքան է երևում, `shift`՝ վերնագրի շեղումը px-ով (անցման պահին)։ */
function part(state: StageState, tall: Tall, view: View, alpha: number, shift: number, now: number): Scene {
  const { layout, open } = state;
  if (isPlain(view) || alpha < 0.004) return { planes: [], glass: [], titles: [] };
  if (view.kind !== "deck") {
    const list = view.kind === "list";
    const slide = list ? state.section(view) : state.decks[view.deck][view.index];
    return { glass: [], planes: [standing(state, slide, alpha, inPlace(state, list ? 1 : 0))], titles: [title(state, tall, slide, view.kind, alpha, shift)] };
  }
  const deck = state.decks[view.deck];
  const { value } = state.spring(view.deck);
  const planes = ribbon(state, view, now).filter((plane): plane is Plane => plane !== null && plane.alpha > 0.01).reverse();
  // Ցանկում ընտրված էր ուրիշ նկար. վերադառնալիս այն հալվում է բաժնի նկարի մեջ
  const ghost = open > 0.7 && state.shown ? planes.find((plane) => plane.id === `p:${deck[clamp(Math.round(value), 0, deck.length - 1)].id}`) : null;
  if (ghost) planes.push({ ...ghost, id: `p:${state.shown!}`, alpha: smooth(0.7, 1, open) });
  const titles = deck.flatMap((slide, index) => {
    const word = wordOf(state, index, now);
    return word.alpha * alpha > 0.004 ? [title(state, tall, slide, "deck", word.alpha * alpha, shift + word.y)] : [];
  });
  const shown = planes.map((plane) => ({ ...plane, alpha: plane.alpha * alpha, along: [plane.along[0], plane.along[1] - (1 - alpha) * layout.gap * 0.12] as [number, number] }));
  return { planes: shown, titles, glass: plates(state, view, alpha) };
}

/** Ապակիները. հեռախոսում՝ տեքստի և որոնման տակ, ամեն տեղ՝ բաժինների անունների պատուհանի տակ։ Բոլորը նույն երանգի են։ */
function plates({ layout, palette: { night }, arriving, entering, open, sheet }: StageState, view: View, alpha: number): Scene["glass"] {
  const seen = alpha * smooth(0.1, 0.7, view === arriving ? entering : 1) * (1 - smooth(0, 0.35, open));
  const look = { tint: (night ? [0.08, 0.045, 0.115, 0.5] : [0.985, 0.955, 0.89, 0.58]) as [number, number, number, number], shine: night ? 0.7 : 1 };
  const glass: Scene["glass"] = layout.upright ? [{ box: layout.panel, alpha: seen, ...look }, { box: layout.find, alpha: seen, ...look }] : [];
  if (sheet > 0.004) glass.push({ box: layout.names, alpha: seen * sheet, ...look });
  return glass;
}

/** Նկարի տեղը ցանկում և թեմայում նույնն է. տարբերությունը միայն այն է, թե որքան էր ոլորված ցանկը։ */
const inPlace = ({ layout: { stand }, scroll }: StageState, list: number): Pose => ({ ...stand, y: stand.y + scroll * list });

/** Մեկ ուղիղ կանգնած նկար (ցանկի կամ թեմայի էջում)։ */
function standing(state: StageState, slide: { id: string }, alpha: number, place: Pose): Plane {
  return { id: `p:${slide.id}`, ...frameOf(state.layout, 1), lit: 0, radius: RADIUS / place.scale, pose: place, along: [0, 0], turn: 0, color: 1, alpha: alpha * state.appear, zoom: 1, float: 0 };
}

/** Ցանկ ↔ թեմա. ցանկի նկարը հալվում է թեմայի նկարի մեջ։ */
function pair(state: StageState, slide: Slide, section: Slide): Plane[] {
  const pose = inPlace(state, 1 - state.pose);
  const old = state.shown ?? section.id;
  const fade = 1 - smooth(0, 0.4, state.pose);
  // Քարտերը թափանցիկ են. մեկը մարում է, մյուսը հայտնվում, որ մեջտեղում երկու տառ իրար վրա չերևա
  if (old === slide.id || fade < 0.01) return [standing(state, slide, 1, pose)];
  return [standing(state, slide, 1 - fade, pose), standing(state, { id: old }, fade, pose)];
}

function title(state: StageState, tall: Tall, slide: Slide, at: View["kind"], alpha: number, y: number): Label {
  const id: ArtId = `s:${slide.id}`;
  const { layout, open, scroll } = state;
  const place = titlePlace(layout, tall(id) ?? titleStyle(layout).size);
  const top = at === "deck" ? mix(place.deck, place.page - scroll, open) : place.page - (at === "list" ? scroll : 0);
  return { id, left: at === "deck" ? mix(place.deckLeft, place.left, open) : place.left, top: top + y, color: state.ink, alpha, moving: y !== 0 || state.busy };
}

/** Գլխավորի սլայդերի ժապավենը։ Հեռախոսում թեքությունը միշտ նույնն է, տեղերը՝ layout.ts, phonePose։ */
export function ribbon(state: StageState, view: View, now = performance.now()): (Plane | null)[] {
  const { layout, open } = state;
  const { upright } = layout;
  const spring = state.spring(view.deck);
  // Սկզբնական թռիչքը՝ միայն այն ժապավենին, որը հիմա գալիս է
  const enter = view === state.arriving ? state.entering : 1;
  const sway = upright ? 0 : Math.sin(now * 0.0011) * state.floating * (1 - open);
  const stand = inPlace(state, 1);
  const group = blend(blend(layout.start, layout.rest, enter), stand, open);
  const frame = frameOf(layout, open);
  return state.decks[view.deck].map((slide, index) => {
    // Հեռախոսում առաջին նկարն էլ գալիս է ներքևից, ինչպես հաջորդները
    const away = index - spring.value + (upright ? 1 - enter : 0);
    const far = Math.abs(away);
    if (far > (upright ? 1.5 : 2.6)) return null;
    const focus = 1 - smooth(0.12, 0.8, far);
    const drift = sway * layout.plane.height * 0.016;
    const gap = layout.plane.height * 1.182 * (1 + (1 - enter) * 0.5 + open * 0.6);
    // Հեռախոսում հարևանները մի քիչ գունավոր են, դեսկթոփում՝ մոխրագույն
    const [pale, faint] = upright ? [0.6, 0.62] : [0, 0.5];
    const shade = mix(faint, 1, focus) * (upright ? 1 - smooth(1, 1.5, far) : 1);
    const own = upright ? phonePose(layout, away) : group;
    return {
      id: `p:${slide.id}`,
      ...frame,
      lit: 1 - open,
      radius: RADIUS / mix(1, layout.stand.scale, open),
      // Բաժինը բացելիս հարևանները մնում են իրենց տեղում և մարում են
      pose: upright ? blend(own, { ...stand, y: stand.y + own.y - layout.rest.y }, open) : own,
      along: [0, upright ? 0 : -away * gap + drift],
      turn: 0,
      color: mix(pale, 1, focus),
      alpha: shade * smooth(0, 0.35, enter) * mix(1, focus, smooth(0, 0.45, open)),
      zoom: mix(1.09, 1, open) + (1 - focus) * 0.03,
      float: sway * 0.012,
    };
  });
}

// Ինչ է անում այս ֆայլը. վիճակից (state.ts) հաշվում է, թե այս կադրում որ նկարը, ապակին և վերնագիրը որտեղ է։
