import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = readFileSync(new URL("../app/components/church-topic-skeleton.tsx", import.meta.url), "utf8");
const pattern = new RegExp(source.match(/=> \/(.+)\/u\.test/u)![1], "u");

test("only a church topic page gets the topic skeleton", () => {
  for (const path of ["/church/rites/blessing-of-pomegranates", "/church/sacraments/baptism", "/church/etiquette/liturgy/"]) assert.ok(pattern.test(path), path);
  for (const path of ["/church", "/church/rites", "/church/section/year", "/church/preview/rites", "/liturgy", "/psalms/1"]) assert.ok(!pattern.test(path), path);
});

// Ինչ է անում այս ֆայլը. ստուգում է, թե որ հասցեներն են ստանում Կարգերի թեմայի կմախքը (church-topic-skeleton.tsx)։
