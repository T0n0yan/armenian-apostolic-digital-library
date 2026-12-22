import assert from "node:assert/strict";
import test from "node:test";
import { contrast, inkOn } from "../app/church-v3/color";
import { buildDecks } from "../app/church-v3/decks.server";
import { layoutFor } from "../app/church-v3/layout";
import { EASE, stepSpring } from "../app/church-v3/motion";
import { arrivalIndex, childView, nextRead, parentView, viewFromPath, viewPath } from "../app/church-v3/path";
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

test("v3. վերնագիրն ու տեքստը ընթեռնելի են բոլոր ֆոների վրա", () => {
  for (const slide of Object.values(decks).flat()) {
    assert.ok(contrast(slide.bg, slide.accent) >= 3, `${slide.title}: վերնագիր ${contrast(slide.bg, slide.accent).toFixed(2)}`);
    for (const bg of [slide.bg, slide.accent]) assert.ok(contrast(bg, inkOn(bg)) >= 4.5, `${slide.title}: տեքստ`);
  }
});

test("v3. ներս, հետ, հաջորդը", () => {
  const home = { kind: "deck" as const, deck: "", index: 3 };
  const section = childView(home, decks);
  assert.equal(section.deck, decks[""][3].slug);
  assert.equal(arrivalIndex(section, parentView(section), {}, decks), 3);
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
