import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildDecks, buildMoments } from "../app/church-v3/decks.server";
import { frameOf, layoutFor, LONGEST_WORD, phonePose, titleStyle } from "../app/church-v3/layout";
import { changeWords, EASE, stepSpring, wordAt, type Word } from "../app/church-v3/motion";
import { arrivalIndex, childView, newAddress, nextRead, parentView, viewFromPath, viewPath } from "../app/church-v3/path";
import { planeCorners } from "../app/church-v3/matrix";
import { wheelPull } from "../app/church-v3/wheel";
import { SITUATIONS } from "../app/data/situations";
import { CHURCH_SECTIONS } from "../app/data/church-sections";
import { guideFromRow, type GuideRow } from "../app/utils/guides";

const content = JSON.parse(readFileSync(new URL("./fixtures/church-content.json", import.meta.url), "utf8")) as { guides: GuideRow[] };
const guides = content.guides.map(guideFromRow);
const decks = buildDecks(CHURCH_SECTIONS, guides);

test("v3. ամեն սլայդ ունի իր հասցեն, և հասցեն բացում է հենց այն", () => {
  assert.equal(decks[""].length, 6);
  for (const { slug: deck } of decks[""]) decks[deck].forEach((slide, index) => {
    if (slide.out) return;
    const view = { kind: "read" as const, deck, index };
    assert.deepEqual(viewFromPath(viewPath(view, decks), decks), view);
  });
  assert.equal(viewFromPath("/church/sacraments/no-such", decks), null);
  assert.equal(viewFromPath("/church/no-such", decks), null);
  assert.equal(viewFromPath("/church/sacraments/baptism/extra", decks), null);
});

test("v3. հին հասցեները բացում են նոր էջերը", () => {
  // Բաժինների ցուցակի ամեն հին հասցե (#-ով էլ) իր էջն ունի
  for (const section of CHURCH_SECTIONS) for (const item of section.items) {
    if (!item.to.startsWith("/church/")) continue;
    const [path, hash] = item.to.split("#");
    const page = newAddress(path, hash ? `#${hash}` : "", decks) ?? path;
    assert.equal(viewFromPath(page, decks)?.kind, "read", item.to);
  }
  assert.equal(newAddress("/church/rites", "#matagh", decks), "/church/rites/matagh");
  assert.equal(newAddress("/church/sacraments", "#baptism", decks), "/church/sacraments/baptism");
  assert.equal(newAddress("/church/rites", "#burial", decks), "/church/remembrance");
  assert.equal(newAddress("/church/remembrance", "#seventh-day", decks), null, "էջի ներսի մասը մնում է տեղում");
  // Ծիսակարգերի բոլոր մասերը ցուցակում են
  const rites = guides.find((guide) => guide.slug === "rites")!;
  for (const block of rites.body.blocks) if (block.id !== "burial") assert.ok(viewFromPath(`/church/rites/${block.id}`, decks), block.id);
});

test("v3. «Հաջորդը» երբեք չի տանում դուրս և անցնում է բոլոր էջերով", () => {
  const seen = new Set<string>();
  let view = viewFromPath("/church/sacraments/intro", decks)!;
  while (!seen.has(viewPath(view, decks))) { seen.add(viewPath(view, decks)); assert.ok(!decks[view.deck][view.index].out); view = nextRead(view, decks); }
  assert.equal(seen.size, decks[""].flatMap(({ slug }) => decks[slug]).filter((slide) => !slide.out).length);
});

test("v3. ներս, հետ, հաջորդը", () => {
  const home = { kind: "deck" as const, deck: "", index: 3 };
  const section = childView(home, decks);
  assert.equal(section.deck, decks[""][3].slug);
  assert.equal(arrivalIndex(section, parentView(section), {}, decks), 3);
  assert.equal(section.kind, "list");
  const when = viewFromPath("/church/when", decks)!;
  assert.equal(viewPath(when, decks), "/church/when");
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

test("v3. տեքստը փոխվում է մեկ անգամ՝ միանգամից վերջնականին", () => {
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

test("v3. ցանկի և ընթերցման էջերի նկարը սյունակից դուրս չի գալիս, վերնագիրը նկարի վրա չի ընկնում", () => {
  for (const [w, h] of [[320, 568], [390, 844], [812, 375], [820, 1180], [1024, 700], [1280, 800], [1440, 900], [2560, 1080]]) {
    const layout = layoutFor(w, h);
    const { hero, wide: side, upright, find, names, top } = layout;
    const title = titleStyle(layout);
    assert.ok(hero.left >= side - 0.5 && hero.left + hero.width <= w - side + 0.5, `${w}×${h} նկար`);
    if (!upright) assert.ok(side + title.width <= hero.left && title.size >= 20, `${w}×${h} վերնագիր ${title.size}`);
    if (!upright) assert.ok(names.top >= 0 && names.top + names.height <= h && names.left > w / 2 - 60, `${w}×${h} անունների պատուհանը`);
    if (upright) assert.ok(find.top > layout.panel.top + layout.panel.height && find.left + find.width <= w - 74 && find.width > 200, `${w}×${h} որոնման դաշտը`);
    assert.ok(hero.top > top, `${w}×${h} վերևի տողը`);
  }
});

test("v3. «Ի՞նչ անել, երբ…»-ի տողերը տանում են գոյություն ունեցող էջ", () => {
  const moments = buildMoments(SITUATIONS, decks);
  assert.ok(moments.length >= 5 && moments.some((item) => item.inside));
  for (const { inside, to, steps } of moments) {
    assert.ok(steps.length && to.startsWith("/church/"));
    if (inside) assert.deepEqual(viewFromPath(viewPath(inside, decks), decks), inside);
  }
});

test("v3. հեռախոսում ապակին թեք նկարը չի ծածկում, հարևանները երևում են", () => {
  for (const [w, h] of [[320, 568], [360, 600], [360, 800], [390, 844], [412, 915], [820, 1180]]) {
    const layout = layoutFor(w, h);
    const name = `${w}×${h}`;
    const { size, crop } = frameOf(layout, 0);
    assert.ok(crop.every((part) => part > 0.4 && part <= 1.0001), `${name} նկարի կտրվածքը`);
    const box = (away: number) => {
      const corners = planeCorners(layout, { id: "p:x", size, crop, pose: phonePose(layout, away), along: [0, 0], turn: 0, color: 1, alpha: 1, zoom: 1, float: 0, lit: 0, radius: 0 });
      const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
      return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
    };
    const now = box(0);
    assert.ok(now.top >= layout.top && now.bottom < layout.panel.top - 4 && now.left >= 4 && now.right <= w - 4, `${name} նկարը կոճակների և տեքստի արանքում է`);
    const end = layout.panel.top + layout.panel.height;
    assert.ok(Math.abs(end - (h - 86)) < 1 && box(1).top > end - 90 && box(1).top < end - 40 && box(1).bottom > end + 40, `${name} հաջորդը դուրս է գալիս ապակու տակից`);
    assert.ok(box(-1).bottom > 20 && box(-1).bottom < now.top + 16, `${name} նախորդը երևում է վերևում`);
    for (const at of [-1, -0.5, -0.2]) assert.ok(box(at + 1).top > box(at).bottom - 16, `${name} շարժվելիս նկարները իրար չեն ծածկում`);
  }
});

test("v3. հեռախոսում բաժինների անունները բացվում են տեքստի և վերևի կոճակների արանքում, մատի չափի տողերով", () => {
  for (const [w, h, rem] of [[320, 568, 16], [360, 600, 16], [360, 780, 20], [390, 664, 16], [412, 804, 14], [430, 932, 16], [820, 1180, 16]]) {
    const { names, dots, panel, top } = layoutFor(w, h, rem);
    const name = `${w}×${h}, տառը ${rem}`;
    assert.ok(names.top >= top && names.top + names.height <= panel.top - 11, `${name} պատուհանը տեքստը չի փակում`);
    assert.ok(names.left >= 0 && names.left + names.width <= w - 9, `${name} եզրերը`);
    assert.ok(names.row >= 28, `${name} տողը ${names.row.toFixed(0)} px է`);
    assert.ok(dots + rem * 4.5 < panel.top, `${name} կետերը ապակուն չեն հասնում`);
  }
});
