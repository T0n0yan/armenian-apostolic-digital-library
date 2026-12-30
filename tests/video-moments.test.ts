import assert from "node:assert/strict";
import test from "node:test";

import { verseView } from "../app/utils/psalm-verse-view";
import { clockTime, momentFromSearch, momentPath, videoQuestions } from "../app/utils/video-moments";

test("տեսանյութի հարցերը վերցվում են միայն րոպեով սկսվող տողերից", () => {
  const text = "ՄԱՏՆՈՒԹՅՈՒՆ\n\nՔննարկվում են հետևյալ հարցերը․ 📜\n\n01:44 Թեև հրեաները չէին ցանկանում։ Ինչո՞ւ։\n\n09:21 Որն է այս երևույթի\nնշանակությունը (Մատթ. 7:13)։\n\n1:02:05 Վերջին հարցը։";
  assert.deepEqual(videoQuestions(text), [
    { seconds: 104, time: "01:44", text: "Թեև հրեաները չէին ցանկանում։ Ինչո՞ւ։" },
    { seconds: 561, time: "09:21", text: "Որն է այս երևույթի նշանակությունը (Մատթ. 7:13)։" },
    { seconds: 3725, time: "1:02:05", text: "Վերջին հարցը։" },
  ]);
  assert.deepEqual(videoQuestions("Լեռան քարոզը\n(Մարկ. 1:40-45, Մատթ. 8:1-4)\n7:13-14 համարները"), []);
});

test("պահի հղումը և նրա կարդալը", () => {
  assert.equal(momentPath("/gospel/532", 521.8), "/gospel/532?t=521");
  assert.equal(momentPath("/gospel/532", 0), "/gospel/532");
  assert.equal(momentFromSearch("?t=521"), 521);
  for (const wrong of ["", "?t=", "?t=-5", "?t=abc", "?t=night", "?t=9999999"]) assert.equal(momentFromSearch(wrong), 0);
  assert.equal(clockTime(521), "8:41");
  assert.equal(clockTime(3725), "1:02:05");
});

test("սաղմոսի հարևան համարները հավաքվում են արդեն բերած ցանկից", () => {
  const psalm = { psalmPath: "/psalms/47", title: "Սաղմոս", verses: [{ number: 2, text: "Ա" }, { number: 3, text: "Բ" }, { number: 5, text: "Գ" }] };
  assert.deepEqual(verseView(psalm, 3), { path: "/psalms/47/3", label: "Սաղմոս 47:3", verse: 3, text: "Բ", previous: 2, next: 5 });
  assert.equal(verseView(psalm, 2)?.previous, null);
  assert.equal(verseView(psalm, 5)?.next, null);
  assert.equal(verseView(psalm, 4), null);
});
