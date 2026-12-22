import assert from "node:assert/strict";
import test from "node:test";
import { bandFor, bandRows, GAP } from "../app/church-v3/band";
import { contrast, CREAM } from "../app/church-v3/color";
import { buildDecks, buildMoments } from "../app/church-v3/decks.server";
import { layoutFor, LONGEST_WORD } from "../app/church-v3/layout";
import { changeWords, EASE, reveal, stepSpring, wordAt, type Word } from "../app/church-v3/motion";
import { arrivalIndex, childView, nextRead, parentView, viewFromPath, viewPath } from "../app/church-v3/path";
import { wheelPull } from "../app/church-v3/wheel";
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

/** Trackpad. մատն արագանում է և `ms`-ի ընթացքում քաշում `pixels` (մի քիչ անհարթ, ինչպես իսկական մատը), հետո գալիս է թուլացող իներցիան։ */
function stroke(pixels: number, ms: number, way = 1, at = 0) {
  const count = Math.round(ms / 16);
  const shape = Array.from({ length: count }, (_, i) => 0.6 + (0.8 * i) / count + (i % 2 ? 0.03 : -0.03));
  const whole = shape.reduce((sum, part) => sum + part, 0);
  const events = shape.map((part, i): [number, number] => [(way * pixels * part) / whole, at + i * 16]);
  for (let size = (pixels * shape[count - 1]) / whole, i = count; size > 1; i++) { size *= 0.93; events.push([way * size, at + i * 16]); }
  return events;
}
/** Քանի՞ նկար անցավ ամեն կանգառին։ */
function lands(events: [number, number][]) {
  const wheel = wheelPull();
  const all: number[] = [];
  let last = 0;
  const note = (land: number | null) => { if (land !== null) all.push(land); };
  for (const [delta, at] of events) {
    if (at - last > 140) note(wheel.end().land);
    note(wheel.push(delta, delta * -3, at).land);
    last = at;
  }
  note(wheel.end().land);
  return all;
}
const total = (events: [number, number][]) => lands(events).reduce((sum, land) => sum + land, 0);

test("v3. սքռոլը չափվում է քաշելու երկարությամբ, ոչ թե շարժումների քանակով", () => {
  assert.equal(total(stroke(60, 600)), 0, "հազիվ շարժեց՝ մնում է տեղում");
  assert.equal(total(stroke(430, 600)), 1, "կարճ քաշեց");
  assert.ok([3, 4].includes(total(stroke(1500, 600))), "երկար քաշեց՝ նույն ժամանակում");
  assert.equal(total(stroke(1500, 600, -1)), -total(stroke(1500, 600)), "հետ");
  // նույն երկարությունը՝ դանդաղ թե արագ, գրեթե նույն տեղն է տանում
  for (const ms of [400, 700, 1200]) assert.ok([2, 3].includes(total(stroke(900, ms))), `${ms} մվրկ`);
  // երկու առանձին շարժում
  assert.equal(total([...stroke(430, 400), ...stroke(430, 400, 1, 2500)]), 2);
});

test("v3. սովորական մկնիկ. մեկ չխկոցը մեկ նկար է, երկար պտտելը՝ ավելի", () => {
  const click = (at: number, way = 1): [number, number, number] => [way * 100, way * -120, at];
  const run = (events: [number, number, number][]) => {
    const wheel = wheelPull();
    let [sum, last] = [0, 0];
    for (const [pixels, force, at] of events) {
      if (at - last > 140) sum += wheel.end().land ?? 0;
      sum += wheel.push(pixels, force, at).land ?? 0;
      last = at;
    }
    return sum + (wheel.end().land ?? 0);
  };
  assert.equal(run([click(0)]), 1);
  assert.equal(run([click(0, -1)]), -1);
  assert.equal(run([click(0), click(700), click(1400)]), 3);
  assert.equal(run(Array.from({ length: 30 }, (_, i) => click(i * 40))), 7, "երկար պտտելը իներցիա չի համարվում");
  // trackpad-ի իներցիայի մեջ պատահած 40 px հրումը (ուժը 120) չխկոց չէ
  const tail = stroke(1500, 600).map(([delta, at]): [number, number, number] => [delta, delta * -3, at]);
  assert.equal(run([...tail, [40, -120, tail[tail.length - 1][2] + 16]]), run(tail));
});

test("v3. դեսկթոփում տեքստը փոխվում է մեկ անգամ՝ միանգամից վերջնականին", () => {
  const start: Word[] = [{ index: 0, way: "in", at: -1e9, alpha: 1, y: 0, end: 0 }];
  const words = changeWords(start, 3, 0, 1000);
  assert.deepEqual(words.map(({ index, way }) => [index, way]), [[0, "out"], [3, "in"]], "1-ը և 2-ը չեն երևում");
  assert.equal(wordAt(words[1], 1340).alpha, 0, "նորը սկսում է, երբ հինն արդեն գնացել է");
  assert.equal(wordAt(words[0], 1320).alpha, 0);
  assert.equal(wordAt(words[1], 2201).alpha, 1);
  // կես ճանապարհին հետ եկավ. հին տեքստը շարունակում է իր տեղից, չի թռչում
  const back = changeWords(words, 0, 3, 1160);
  assert.equal(back.length, 1);
  assert.equal(wordAt(back[0], 1160).alpha, wordAt(words[0], 1160).alpha);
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

test("v3. հեռախոսում երկու սլայդի տեքստ երբեք իրար վրա չեն", () => {
  for (let at = 0; at <= 1; at += 0.02) assert.ok(reveal(at) * reveal(1 - at) < 0.001);
});

test("v3. հեռախոսի ժապավենը մեկ փափուկ կոր է, նկարն ու ապակին իրար չեն ծածկում", () => {
  for (const [w, h] of [[320, 568], [360, 600], [390, 844], [412, 915], [820, 1180]]) {
    const { band, panel, upright, top } = layoutFor(w, h);
    assert.ok(upright && band.top >= top && band.top + band.card.height < panel.top, `${w}×${h} նկարը ապակուց վերև է`);
    assert.ok(panel.top + panel.height <= h - 84 && panel.left >= 12, `${w}×${h} ապակին մենյուի կոճակից վերև է`);
    band.path.forEach((point, at) => {
      if (at) assert.ok(point[0] > band.path[at - 1][0] && point[1] > band.path[at - 1][1], "ժապավենը հետ չի գնում");
      // Լայնության փոփոխությունն ինքն էլ մեղմ է փոխվում՝ կոտրված անկյուն չկա
      if (at > 1) assert.ok(Math.abs(point[2] - 2 * band.path[at - 1][2] + band.path[at - 2][2]) < 0.004, `${w}×${h} անկյուն`);
    });
  }
});

test("v3. կենտրոնի նկարը ուղիղ է, հարևանները կպած են նրան", () => {
  const band = bandFor(400, 800, 80, 300);
  const rows = bandRows(band, 0)!;
  assert.ok(Math.abs(rows[0] - 80) < 0.01 && Math.abs(rows[rows.length - 3] - (380 - GAP)) < 0.01);
  for (let at = 1; at < rows.length; at += 3) assert.ok(Math.abs(rows[at] - 1) < 1e-6);
  assert.ok(Math.abs(bandRows(band, 300)![0] - 380) < 0.2);
  assert.equal(bandRows(band, 1e5), null);
  assert.equal(bandRows(band, -1e5), null);
});
