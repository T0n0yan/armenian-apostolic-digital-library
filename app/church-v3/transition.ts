import type { Director } from "./director";
import type { Pose } from "./layout";
import { EASE } from "./motion";
import { depth, isPlain, sectionIndex } from "./path";
import type { View } from "./types";

/** Էջից էջ. հին տեքստը մարում է, նկարը թռչում է իր նոր տեղը, նոր տեքստը հայտնվում է (v3.css-ում՝ նույն ժամերը)։ */
const FLY = 720;
const FADE_OUT = 200;
const FADE_IN = [180, 360] as const;

/** Ինչպես ենք դուրս գալիս թեմայից. `scrolled`՝ ոլորված տեքստից (էջը մարում է իր տեղում), `box`՝ սեղմած «Հաջորդը»-ի փոքր նկարի տեղը էկրանին։ */
export type Leaving = { scrolled: boolean; box: { left: number; top: number; width: number; height: number } | null };

const runs = new WeakMap<Director, { cancel: () => void }>();

/** Անցում մի էկրանից մյուսը։ Promise-ը ավարտվում է, երբ ամեն ինչ տեղում է (false՝ ընդհատվեց)։ */
export function runTransition(stage: Director, from: View, to: View, { scrolled, box }: Leaving): Promise<boolean> {
  runs.get(stage)?.cancel();
  const { decks, layout, tweens } = stage;
  tweens.clear();
  stage.sheet = 0;
  stage.entering = 1;
  stage.arriving = to;
  const deck = [to, from].find((view) => view.kind === "deck");
  if (deck) stage.stand(deck.index);
  const list = [from, to].find((view) => view.kind === "list");
  // Սլայդ ↔ ցանկ. նույն նկարն ու վերնագիրը սահում են իրենց նոր տեղը
  const glide = Boolean(list && deck && sectionIndex(list, decks) === deck.index);
  const swift = isPlain(from) || isPlain(to);
  const landing = stage.spring(to.deck);
  if (from.deck !== to.deck || from.kind === "read") { landing.value = landing.target = to.index; landing.speed = 0; }
  else landing.target = to.index;
  stage.view = glide ? deck! : to;
  stage.from = glide ? list! : from;
  stage.glide = glide;
  stage.shared = Boolean(list && !glide && [from, to].some((view) => view.kind === "read" && view.deck === list.deck));
  stage.way = depth(to) < depth(from) ? -1 : 1;
  stage.gone = scrolled ? 0 : 1;
  stage.come = 0;
  stage.appear = scrolled && stage.shared ? 0 : 1;
  stage.small = box ? smallPose(stage, box) : null;
  stage.rise = box ? 1 : 0;
  stage.pose = from.kind === "read" || !stage.shared ? 1 : 0;
  stage.open = from.kind === "list" ? 1 : 0;
  stage.touch();

  return new Promise((resolve) => {
    let over = false;
    const finish = (done: boolean) => {
      if (over) return;
      over = true;
      if (done) {
        stage.settle(to);
        stage.renderer?.keep((id) => !id.includes("/") || decks[to.deck].some((slide) => slide.id === id.slice(2)));
      }
      resolve(done);
    };
    if (stage.still) { finish(true); stage.apply(); stage.wake(); return; }
    runs.set(stage, { cancel: () => finish(false) });
    if (glide) tweens.add(stage.open, 1 - stage.open, FLY, EASE.plane, (value) => { stage.open = value; });
    else {
      if (stage.gone) tweens.add(1, 0, FADE_OUT, EASE.fade, (value) => { stage.gone = value; });
      tweens.add(0, 1, FADE_IN[1], EASE.fade, (value) => { stage.come = value; }, stage.small ? 360 : FADE_IN[0] / (swift ? 2 : 1)); // «Հաջորդը»-ում վերնագիրը սպասում է, մինչև նկարն անցնի
      if (!stage.appear) tweens.add(0, 1, FADE_OUT, EASE.fade, (value) => { stage.appear = value; });
      if (stage.small) tweens.add(1, 0, FLY, EASE.plane, (value) => { stage.rise = value; });
      else if (stage.shared) tweens.add(stage.pose, to.kind === "read" ? 1 : 0, stage.scroll ? FLY : FADE_IN[1], EASE.plane, (value) => { stage.pose = value; }, stage.appear ? 0 : 90);
    }
    // Ժամաչափ, ոչ թե կադր. եթե ներդիրը թաքնված է, անցումը միևնույնն է կավարտվի։
    window.setTimeout(() => { if (!over && !stage.dead) { tweens.clear(); finish(true); stage.wake(); } }, tweens.left + 30);
    stage.apply();
    stage.paint(performance.now());
    stage.wake();
  });

  function smallPose({ layout: { width, height, plane } }: Director, place: NonNullable<Leaving["box"]>): Pose {
    return { ...layout.stand, x: place.left + place.width / 2 - width / 2, y: height / 2 - place.top - place.height / 2, scale: place.width / plane.width };
  }
}

// Ինչ է անում այս ֆայլը. էջից էջ անցման ժամանակացույցը. ինչն է մարում, ինչն է թռչում և երբ է ավարտվում։
