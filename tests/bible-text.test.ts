import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { BIBLE_BOOKS } from "../app/bible/books";
import { chapterLabels } from "../app/bible/chapters";
import { neighborChapter, placeFromParams, placePath } from "../app/bible/place";

const FOLDER = "app/assets/bible/grabar-1895";
const read = (id: string) => JSON.parse(readFileSync(`${FOLDER}/${id}.json`, "utf8")) as Array<Array<[string, string]>>;

test("75 գիրք կա, ամեն մեկն իր տեքստով", () => {
  assert.equal(BIBLE_BOOKS.length, 75);
  assert.deepEqual(readdirSync(FOLDER).sort(), BIBLE_BOOKS.map((book) => `${book.id}.json`).sort());
  assert.equal(new Set(BIBLE_BOOKS.map((book) => book.slug)).size, 75);
});

test("ամեն գլուխ ունի տեքստ, օտար տառեր և նշաններ չկան", () => {
  for (const { id } of BIBLE_BOOKS) {
    const chapters = read(id);
    assert.equal(chapters.length, chapterLabels(id).length, id);
    chapters.forEach((verses, chapter) => {
      assert.ok(verses.length, `${id} ${chapter + 1}`);
      for (const [label, text] of verses) {
        assert.match(label, /^\d*$/u);
        assert.match(text, /^[\u0531-\u058a\s,.()’՚]+$/u, `${id} ${chapter + 1}:${label}`);
      }
    });
  }
});

test("հասցեները գնում-գալիս են առանց կորստի", () => {
  for (const { id } of BIBLE_BOOKS) {
    chapterLabels(id).forEach((_, chapter) => {
      const place = { kind: "text", id, chapter } as const;
      assert.deepEqual(placeFromParams(...(placePath(place).split("/").slice(2) as [string, string])), place);
    });
  }
  assert.equal(placeFromParams("chka"), null);
  assert.equal(placeFromParams("john", "22"), null);
  assert.equal(placeFromParams("new", "1"), null);
});

test("վերջին գլխից հետո հաջորդ չկա", () => {
  assert.equal(neighborChapter({ kind: "text", id: "JHN", chapter: 20 }, 1), null);
  assert.equal(neighborChapter({ kind: "text", id: "JHN", chapter: 0 }, -1), null);
});

// Ինչ է անում այս ֆայլը. ստուգում է գրաբար տեքստի ֆայլերը (scripts/bible/build-grabar.py-ի արդյունքը) և Աստվածաշնչի հասցեները։
