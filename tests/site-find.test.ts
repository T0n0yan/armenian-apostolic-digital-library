import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { churchDocs } from "../app/data/church-docs";
import { guideFromRow, type GuideRow } from "../app/utils/guides";
import { findInChurch } from "../app/utils/church-find";
import { buildFindIndex, type FindFeast } from "../app/utils/church-find-core";
import { buildLibrary, searchLibrary, type SearchTexts } from "../app/utils/library-search";
import type { SearchIndex } from "../app/utils/local-search";
import { CHURCH_GROUP, materialRow, mergeFound, PLACES_GROUP, type FoundPlace } from "../app/utils/site-find";

const read = <T>(name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8")) as T;
const content = read<{ index: SearchIndex; texts: SearchTexts["texts"] }>("library-content.json");
const church = read<{ guides: GuideRow[]; questions: Array<{ id: number; question: string; answer: string }> }>("church-content.json");
const library = buildLibrary({ version: "1", index: content.index, prepared: [] }, content.texts, "2027-01-01");
const easter: FindFeast = { title: "Սուրբ Զատիկ (Հարություն)", day: "2027-03-28", kind: "taghavar", aliases: ["Զատիկ"] };
const index = buildFindIndex(churchDocs(church.guides.map(guideFromRow), church.questions), [easter]);
const place: FoundPlace = { id: "p1", name: "Էջմիածնի Մայր տաճար", kind: "church", region: "Արմավիր", icon: null, cover: null };
const find = (query: string, places: FoundPlace[] = []) => mergeFound(query, { materials: searchLibrary(library, query), church: findInChurch(index, query), places, notes: [] });

test("մեկ ցուցակ. տոնի հարցին՝ օրը, բնական հարցին՝ ճիշտ էջը մեծ քարտով", () => {
  const feast = find("երբ է զատիկը").best;
  assert.equal(feast?.href, "/church/calendar#2027-03-28");
  assert.equal(feast?.text, "28 մարտի, 2027");
  assert.match(find("ինչ աղոթք կարդալ քնելուց առաջ").best?.title ?? "", /երեկոյան աղոթք/iu);
  assert.match(find("աղոթք մահացածի համար").best?.title ?? "", /Ննջեցյալների/u);
  assert.equal(find("սաղմոս 50").best?.section, "Սաղմոս 50");
  for (const query of ["հայր մեր", "Հայր մեր աղոթքը", "տերունական աղոթք", "hayr mer", "Hayr Mer", "отче наш", "our father", "хайр мер"]) {
    assert.equal(find(query).best?.href, "/pray/69", query);
  }
});

test("մեկ ցուցակ. Կարգերի վերնագիրը գրադարանի տեքստից առաջ է, հավասարների մեջ մեծ քարտ չկա", () => {
  const baptism = find("մկրտություն");
  assert.equal([baptism.best, ...baptism.rows].find(Boolean)?.title.toLocaleLowerCase("hy"), "մկրտություն");
  assert.ok(baptism.groups.includes(CHURCH_GROUP));
  const psalms = find("սաղմոս");
  assert.equal(psalms.best, null);
  const numbers = psalms.rows.flatMap((row) => (row.icon.type === "number" ? [row.icon.value] : []));
  assert.deepEqual(numbers, [...numbers].sort((left, right) => left - right), "սաղմոսները՝ իրենց համարներով");
});

test("մեկ ցուցակ. սրբավայրն իր կոճակով, նույն հարցը՝ մեկ անգամ, անիմաստ բառին՝ ոչինչ", () => {
  const found = find("էջմիածին", [place]);
  assert.equal(found.best?.title, place.name);
  assert.ok(found.groups.includes(PLACES_GROUP));
  const fasting = find("պահք").rows.filter((row) => row.group === CHURCH_GROUP).map((row) => row.title);
  assert.equal(new Set(fasting).size, fasting.length);
  assert.deepEqual(find("բլաբլուզզ"), { best: null, rows: [], groups: [] });
});

test("սաղմոսի հղումը՝ իր համարով, նաև երբ համարը միայն ձայնագրության անվան մեջ է", () => {
  const psalm = searchLibrary(library, "սաղմոս 50")[0];
  const nameless = { ...psalm, numberValue: null, found: undefined, excerpt: "", preview: { ...psalm.preview, mediaTitle: "Սաղմոս 47" } };
  const row = materialRow(nameless, 0, "սաղմոս");
  assert.equal(row.href, "/psalms/47");
  assert.deepEqual(row.icon, { type: "number", value: 47 });
});

// Ինչ է անում այս ֆայլը. ստուգում է ամբողջ կայքի որոնման միասնական ցուցակը (app/utils/site-find.ts) իրական տեքստերով։
