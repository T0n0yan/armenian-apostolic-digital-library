import assert from "node:assert/strict";
import test from "node:test";

import { churchDocs } from "../app/data/church-docs";
import { findInChurch } from "../app/utils/church-find";
import { buildFindIndex } from "../app/utils/church-find-core";
import type { Guide } from "../app/utils/guides";

const more = "## Ի՞նչ է\nՊսակը խորհուրդ է։\n\n## Ե՞րբ է Եկեղեցին լուծում պսակը\n### Պատճառները\nԵկեղեցին հեշտությամբ չի լուծում։\n\n? Կարելի՞ է պսակվել տանը\nՈչ, եկեղեցում։";
const guide = { slug: "sacraments", kind: "guide", link: "", section: "sacraments", title: "Յոթ խորհուրդներ", description: "", summary: "", status: "published", body: { blocks: [{ id: "matrimony", title: "Պսակ", text: "Պսակը խորհուրդ է։", more }], faq: [] } } as unknown as Guide;
const docs = churchDocs([guide], []);
const index = buildFindIndex(docs);

test("որոնում. երկար էջի մասը գտնվում է և տանում է հենց այդ մասին", () => {
  // «ամուսնալուծություն», «ապահարզան» բառերը հետ կգան, երբ հարց 3-ը բացվի (church-aliases.ts)
  for (const query of ["Պսակի լուծումը"]) {
    assert.equal(findInChurch(index, query).hits[0]?.doc.href, "/church/sacraments/matrimony#part-1", query);
  }
});

test("որոնում. երկար էջի հարցը նույնպես գտնվում է", () => {
  assert.equal(findInChurch(index, "պսակվել տանը").hits[0]?.doc.href, "/church/sacraments/matrimony#faq-0");
});

test("որոնում. ենթավերնագրի նշանը հատվածում չի երևում, հասցեները չեն կրկնվում", () => {
  assert.ok(docs.every((doc) => !doc.body?.includes("###")));
  assert.equal(new Set(docs.map((doc) => doc.href)).size, docs.length);
});

// Ինչ է անում այս ֆայլը. ստուգում է, որ Կարգերի որոնումը գտնում է երկար էջերի մասերն ու հարցերը (church-docs.ts, detailDocs)։
