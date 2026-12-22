import assert from "node:assert/strict";
import test from "node:test";
import { contrast, CREAM } from "../app/church-v3/color";
import { buildDecks, buildMoments } from "../app/church-v3/decks.server";
import { layoutFor, LONGEST_WORD } from "../app/church-v3/layout";
import { EASE, landOn, reveal, stepSpring } from "../app/church-v3/motion";
import { arrivalIndex, childView, nextRead, parentView, viewFromPath, viewPath } from "../app/church-v3/path";
import { wheelGate } from "../app/church-v3/wheel";
import { SITUATIONS } from "../app/data/situations";
import { CHURCH_SECTIONS } from "../app/data/church-sections";

const decks = buildDecks(CHURCH_SECTIONS);

test("v3. ամեն սլայդ ունի իր հասցեն, և հասցեն բացում է հենց այն", () => {
  assert.equal(decks[""].length, 6);
  for (const { slug: deck } of decks[""]) decks[deck].forEach((_, index) => {
    const view = { kind: "read" as const, deck, index };
    assert.deepEqual(viewFromPath(viewPath(view, decks).replace("/church/v3/", ""), decks), view);
  });
  assert.equal(viewFromPath("sacraments/no-such", decks), null);
  assert.equal(viewFromPath("no-such", decks), null);
  assert.equal(viewFromPath("sacraments/baptism/extra", decks), null);
});

test("v3. վերնագրի եզրագիծը ընթեռնելի է բոլոր նկարների վրա", () => {
  for (const slide of Object.values(decks).flat()) assert.ok(contrast(slide.paint, CREAM) >= 4.5, `${slide.title}: ${contrast(slide.paint, CREAM).toFixed(2)}`);
});

test("v3. ներս, հետ, հաջորդը", () => {
  const home = { kind: "deck" as const, deck: "", index: 3 };
  const section = childView(home, decks);
  assert.equal(section.deck, decks[""][3].slug);
  assert.equal(arrivalIndex(section, parentView(section), {}, decks), 3);
  assert.equal(section.kind, "list");
  const when = viewFromPath("when", decks)!;
  assert.equal(viewPath(when, decks), "/church/v3/when");
  assert.equal(arrivalIndex(when, parentView(when), { "": 4 }, decks), 4);
  const topic = { kind: "read" as const, deck: "sacraments", index: 2 };
  assert.deepEqual(parentView(topic), { kind: "list", deck: "sacraments", index: 2 });
  const last = { kind: "read" as const, deck: "know", index: decks.know.length - 1 };
  assert.deepEqual(nextRead(last, decks), { kind: "read", deck: "sacraments", index: 0 });
  assert.equal(arrivalIndex(last, parentView(last), {}, decks), last.index);
});

test("v3. զսպանակը հասնում է տեղ, կորերը 0-ից 1 են, նկարը տեղավորվում է էկրանում", () => {
  const spring = { value: 0, speed: 0, target: 1 };
  let frames = 0;
  while (stepSpring(spring, 1 / 60)) assert.ok(++frames < 180);
  assert.equal(spring.value, 1);
  for (const ease of Object.values(EASE)) { assert.equal(ease(0), 0); assert.equal(ease(1), 1); }
  for (const [w, h] of [[320, 568], [390, 844], [812, 375], [820, 1180], [1280, 800], [2560, 1080]]) {
    const { plane } = layoutFor(w, h);
    assert.ok(plane.width < w && plane.height < h * 0.7, `${w}×${h}`);
  }
});

test("v3. բոլոր վերնագրերը տեղավորվում են նույն տառաչափով", () => {
  for (const slide of Object.values(decks).flat()) for (const word of slide.title.split(/\s+/)) assert.ok(word.length <= LONGEST_WORD, word);
});

/** Mac-ի trackpad. կտրուկ արագացում, հետո երկար թուլացող իներցիա (մի քիչ անհարթ)։ */
function swipe(peak: number, at: number, way = 1) {
  const events: [number, number][] = [];
  for (let i = 0; i < 6; i++) events.push([way * Math.max(2, (peak * (i + 1)) / 6), at + i * 16]);
  let size = peak;
  for (let i = 6; size > 1; i++) { size *= 0.965; events.push([way * Math.max(1, Math.round(size * (i % 3 ? 1 : 0.82))), at + i * 16]); }
  return events;
}
const steps = (events: [number, number][]) => { const gate = wheelGate(); return events.reduce<number[]>((all, [delta, at]) => { const way = gate(delta, at); return way ? [...all, way] : all; }, []); };

test("v3. մեկ շարժում = մեկ սլայդ, որքան էլ կտրուկ լինի", () => {
  for (const peak of [12, 40, 120, 300, 700]) assert.deepEqual(steps(swipe(peak, 0)), [1], `ուժը ${peak}`);
  // երկրորդ շարժումը՝ առաջինի իներցիան դեռ չավարտված
  const cut = swipe(200, 0).filter(([, at]) => at < 700);
  assert.deepEqual(steps([...cut, ...swipe(200, 716)]), [1, 1]);
  assert.deepEqual(steps([...cut, ...swipe(200, 1000, -1)]), [1, -1]);
  // բրաուզերը ուշանում է. հրումների մի մասը կորում կամ միանում է
  for (const [from, to] of [[500, 680], [700, 890], [600, 1000]]) assert.deepEqual(steps(swipe(300, 0).filter(([, at]) => at < from || at > to)), [1], `դադար ${from}–${to}`);
  const merged = swipe(300, 0).reduce<[number, number][]>((all, [delta, at], i) => { if (i % 5 < 3 && all.length) { all[all.length - 1] = [all[all.length - 1][0] + delta, at]; return all; } return [...all, [delta, at]]; }, []);
  assert.deepEqual(steps(merged), [1]);
  // սովորական մկնիկ. առանձին կտկտոցներ և արագ պտտել
  assert.deepEqual(steps([[100, 0], [100, 700], [100, 1400]]), [1, 1, 1]);
  assert.deepEqual(steps([[120, 0], [120, 40], [120, 80], [120, 120]]), [1]);
});

test("v3. ցանկի էջում նկարն ու ցանկը տեղավորվում են բոլոր էկրաններում", () => {
  for (const [w, h] of [[320, 568], [390, 844], [812, 375], [820, 1180], [1280, 800], [2560, 1080]]) {
    const { shelf, side, upright } = layoutFor(w, h);
    assert.ok(shelf.left + shelf.width <= w - side + 0.5, `${w}×${h} նկար`);
    if (!upright) assert.ok(shelf.column >= shelf.left + shelf.width && w - shelf.column > 250, `${w}×${h} ցանկ`);
  }
});

test("v3. «Ի՞նչ անել, երբ…»-ի տողերը տանում են գոյություն ունեցող էջ", () => {
  const moments = buildMoments(SITUATIONS, decks);
  assert.ok(moments.length >= 5 && moments.some((item) => item.inside));
  for (const { inside, to, steps } of moments) {
    assert.ok(steps.length && to.startsWith("/church/"));
    if (inside) assert.deepEqual(viewFromPath(viewPath(inside, decks).replace("/church/v3/", ""), decks), inside);
  }
});

test("v3. մատով սլայդերը. արագ-արագ քաշելիս ամեն քաշելը մեկ սլայդ է, հետ քաշելը չեղարկում է", () => {
  const land = (heading: number, grabbed: number, value: number, speed: number) => landOn({ heading, grabbed, value, speed, last: 5 });
  assert.equal(land(0, 0, 0.3, 0.002), 1);
  assert.equal(land(1, 0.4, 0.7, 0.002), 2, "երկրորդ քաշելը, երբ առաջինը դեռ չէր հասել");
  assert.equal(land(2, 1.2, 1.5, 0.003), 3);
  assert.equal(land(1, 1, 1.6, -0.002), 1, "միտքը փոխեց");
  assert.equal(land(0, 0, 1.3, 0.002), 1, "մեկ կտրուկ քաշելը մեկ սլայդ է");
  assert.equal(land(0, 0, 3.1, 0), 3, "երկար քաշեց");
  assert.equal(land(0, 0, 0.2, 0), 0);
  assert.equal(land(5, 5, 5.1, 0.004), 5);
  assert.equal(land(0, 0, -0.1, -0.004), 0);
  // երկու սլայդի տեքստ երբեք իրար վրա չեն
  for (let at = 0; at <= 1; at += 0.02) assert.ok(reveal(at) * reveal(1 - at) < 0.001);
});
