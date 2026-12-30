// Աստվածաշնչի 3D գիրքը. փակ կազմ → գրքերի ցանկ → գլուխներ → տեքստ
import { bookById } from "../books";
import { type LastRead, readLast, saveLast } from "../last-read";
import { direction, neighborChapter, type Place, samePlace } from "../place";
import { loadBook, readyBook } from "../texts";
import { loadImage } from "./gl-parts";
import { createHands } from "./hands";
import { createLoop } from "./loop";
import { hand, PAGE_H, PAGE_W, plain, title } from "./page-draw";
import { BLANK, createPageStore } from "./page-store";
import { loadInitial } from "./pages-text";
import { createStage } from "./stage";
import { bibleImage } from "./stage-view";
import { createTurner, type Spread } from "./turner";
import { listenWindow } from "./window-events";

export type BookEvents = {
  onPlace(place: Place): void;
  onLast(last: LastRead): void;
  onMic(on: boolean, power: number): void;
  onTip(text: string): void;
};
export type Book = NonNullable<Awaited<ReturnType<typeof createBook>>>;

const TEXT_FAILED = "Տեքստը չբեռնվեց։ Ստուգեք ինտերնետը և նորից սեղմեք։";

/** null՝ սարքը 3D չի կարող. էջը ցույց է տալիս պարզ տեքստը։ */
export async function createBook(canvas: HTMLCanvasElement, layer: HTMLElement, first: Place, day: boolean, events: BookEvents) {
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const [stage, khA, khB, khC] = await Promise.all([
    createStage(canvas), ...["khA", "khB", "khC"].map((name) => loadImage(bibleImage(name))),
    ...[title(40), plain(40), hand(40)].map((font) => document.fonts.load(font, "ԱԲԵԻաբ12")),
  ] as const) as [Awaited<ReturnType<typeof createStage>>, HTMLImageElement, HTMLImageElement, HTMLImageElement];
  if (!stage) return null;

  let place: Place = { kind: "closed" };
  let at = 0;
  let last = readLast();
  let request = 0;
  const turner = createTurner({ still, done: () => settle(), wake: () => loop.wake() });
  const pages = createPageStore(stage, { khA, khB, khC }, () => last, turner.used);
  const loop = createLoop({
    stage, canvas, still, turner: () => turner, texture: pages.texture, closed: () => place.kind === "closed",
    settled: () => settle(), onMic: events.onMic, onOut: () => events.onTip("Մոմերը հանգան։ Սեղմեք մոմին, որ նորից վառվի։"),
  }, day);
  const single = () => stage.kind === "p";
  const step = () => (single() ? 1 : 2);
  const spread = (to: Place, page: number): Spread => {
    const keys = pages.keysOf(to);
    if (single()) return [BLANK, keys[page] ?? BLANK];
    return to.kind === "book" && keys.length === 1 ? [BLANK, keys[0]] : [keys[page] ?? BLANK, keys[page + 1] ?? BLANK];
  };
  const inside = (page: number) => page >= 0 && page < pages.keysOf(place).length;

  function arrive(to: Place, page: number) {
    const moved = !samePlace(place, to);
    place = to;
    at = page;
    if (to.kind === "text") {
      const listed = last.id !== to.id || last.chapter !== to.chapter;
      last = { id: to.id, chapter: to.chapter, page };
      saveLast(last);
      events.onLast(last);
      if (listed) pages.forgetLists();
    }
    if (moved) events.onPlace(to);
  }

  /** Գնալ տեղ։ page −1՝ վերջին էջը։ quiet՝ առանց թերթելու (էջը հենց նոր է բացվել)։ */
  async function go(to: Place, page = 0, quiet = false) {
    const mine = ++request;
    if (to.kind === "text") {
      try { if (!readyBook(to.id)) await loadBook(to.id); } catch { events.onTip(TEXT_FAILED); return; }
      await loadInitial(readyBook(to.id)?.[to.chapter]);
      if (mine !== request) return;
    }
    const count = pages.keysOf(to).length;
    let target = page < 0 ? count - 1 : Math.min(page, count - 1);
    if (!single()) target -= target % 2;
    const same = samePlace(to, place);
    if (same && target === at && !quiet) return;
    hands.clear();
    const from = place;
    const dir = same ? Math.sign(target - at) : direction(from, to);
    arrive(to, target);
    if (quiet) {
      turner.set(to.kind === "closed" ? null : spread(to, target));
      settle();
    } else if (to.kind === "closed") turner.cover(null);
    else if (from.kind === "closed") turner.cover(spread(to, target));
    else turner.turn(spread(to, target), dir, same || to.kind === "text" ? 1 : 3);
  }

  function up() {
    const book = "id" in place ? bookById(place.id) : null;
    if (place.kind === "text") void go({ kind: "book", id: place.id }, Math.floor(place.chapter / 50));
    else if (book) void go({ kind: "index", testament: book.testament });
    else void go({ kind: "closed" });
  }
  function turn(dir: number) {
    if (place.kind === "closed") {
      if (dir > 0) void go({ kind: "index", testament: "new" });
      return;
    }
    const chapter = neighborChapter(place, dir);
    if (inside(at + dir * step())) void go(place, at + dir * step());
    else if (chapter) void go(chapter, dir > 0 ? 0 : -1);
    else if (dir < 0) up();
  }

  /** Շարժումն ավարտվեց. դնում ենք սեղմվող տեղերը և պատրաստում հաջորդ էջերը։ */
  function settle() {
    hands.clear();
    const now = turner.now;
    if (!now) hands.spot(stage!.point(-0.008, 0.19, 0.038), stage!.point(0.309, -0.19, 0.038), "Բացել Աստվածաշունչը", () => turn(1), "cover");
    now?.forEach((key, i) => {
      const side = i ? 1 : -1;
      const on = (x: number, y: number) => stage!.pagePoint(side, side > 0 ? x / PAGE_W : 1 - x / PAGE_W, 1 - y / PAGE_H);
      for (const { x, y, w, h, label, book, chapter } of pages.hits(key)) {
        const id = book ?? ("id" in place ? place.id : "");
        const to: Place = chapter === undefined ? { kind: "book", id } : { kind: "text", id, chapter };
        hands.spot(on(x, y), on(x + w, y + h), label, () => void go(to), "", () => void loadBook(id).catch(() => undefined));
      }
    });
    for (let i = 0; i < 3; i++) {
      const [tip, foot] = stage!.candle(i);
      hands.spot([Math.min(tip[0], foot[0]) - 14, tip[1] - 14], [Math.max(tip[0], foot[0]) + 14, Math.max(foot[1], tip[1] + 42)], "Մոմ", () => {
        if (loop.day) events.onTip("Մոմը վառվում է մութ տեսքում");
        else if (loop.candles.all[i].to) loop.candles.snuff(i);
        else loop.candles.light(i);
      }, "candle");
    }
    const keys = pages.keysOf(place);
    const near = [0, 1].flatMap((i) => [keys[at + step() + i], keys[at - step() + i]]);
    const other = place.kind === "closed" ? ["i:new:0", single() ? null : "i:new:1"] : place.kind === "index" ? [`i:${place.testament === "new" ? "old" : "new"}:0`] : [];
    pages.warm([...near, ...other], () => turner.busy);
    loop.wake();
  }

  const hands = createHands(layer, {
    touch: turner.finish,
    jump: turn,
    width: () => stage.pagePoint(1, 1, 0.5)[0] - stage.pagePoint(1, 0, 0.5)[0],
    travel: () => (single() ? 1.05 : 1.75),
    start(dir) {
      const page = at + dir * step();
      if (still || place.kind === "closed" || !inside(page)) return false;
      hands.clear();
      turner.grab(spread(place, page), dir);
      dragged = page;
      return true;
    },
    move: turner.drag,
    end(push, speed, cancelled) {
      if (turner.release(push, speed, cancelled)) arrive(place, dragged);
    },
  });
  let dragged = 0;

  async function fit() {
    const kind = innerWidth > innerHeight * 1.02 ? "d" : "p";
    const changed = stage!.kind !== kind;
    if (changed) await stage!.show(kind);
    loop.resize();
    turner.finish();
    if (changed && place.kind !== "closed") {
      if (kind === "d") at -= at % 2;
      turner.set(spread(place, at));
    }
    settle();
  }
  await fit();
  const unlisten = listenWindow({ fit: () => void fit(), turn, up: () => { if (place.kind !== "closed") up(); } });
  events.onLast(last);
  if (first.kind !== "closed") await go(first, first.kind === "text" && first.id === last.id && first.chapter === last.chapter ? last.page : 0, true);
  if (!day) setTimeout(() => loop.candles.light(), 350);
  void loadBook(last.id).then((text) => loadInitial(text[last.chapter])).then(() => settle()).catch(() => undefined);

  return {
    go, up, setDay: loop.setDay, toggleMic: loop.toggleMic,
    /** Հասցեն փոխվեց դրսից (բրաուզերի «Հետ»). եթե արդեն այնտեղ ենք, ոչինչ չի լինում։ */
    follow: (to: Place) => { if (!samePlace(to, place)) void go(to); },
    openLast: () => void go({ kind: "text", id: last.id, chapter: last.chapter }, last.page),
    destroy() {
      request++;
      unlisten();
      pages.stop();
      hands.destroy();
      loop.destroy();
      stage.destroy();
    },
  };
}

// Ինչ է անում այս ֆայլը. կապում է գիրքը, մատը, մոմերը և հասցեն իրար։ Կանչում է components/bible/bible-stage.tsx-ը։
