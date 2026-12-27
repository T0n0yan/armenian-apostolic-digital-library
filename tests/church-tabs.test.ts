import assert from "node:assert/strict";
import test from "node:test";
import { firstGroup, groupsOf, isShort, openAtFirst, type GroupKey, type Section } from "../app/church-v3/groups";

const part = (id: string, group?: GroupKey, first?: boolean): Section => ({ id, title: id, name: id, body: null, group, first });

test("Կարգերի թեման. մինչև 5 մասով էջը չի բաժանվում", () => {
  const parts = ["1", "2", "3", "4", "5"].map((id) => part(id));
  assert.equal(isShort(parts), true);
  assert.equal(isShort([...parts, part("6")]), false);
});

test("Կարգերի թեման. մասերը գնում են իրենց բաժինը, ոչ մեկը չի կորչում, դատարկ բաժին չկա", () => {
  const parts = [part("ask", "ask"), part("a"), part("b"), part("steps", "do"), part("c", "know")];
  const groups = groupsOf(parts);
  assert.deepEqual(groups.map((group) => [group.label, group.sections.map((section) => section.id), group.loose]), [
    ["Ինչ անել", ["steps"], true], ["Իմանալ", ["a", "b", "c"], false], ["Հարցեր", ["ask"], true],
  ]);
  assert.deepEqual(groupsOf(parts.slice(1, 3)).map((group) => group.key), ["know"]);
});

test("Կարգերի թեման. էջը սկսվում է քայլերից, եթե կան, այլապես՝ «Իմանալ»-ից", () => {
  const know = ["a", "b", "c"].map((id) => part(id));
  assert.equal(firstGroup(groupsOf([part("when", "do", true), ...know])), 0);
  assert.equal(firstGroup(groupsOf([part("steps", "do"), ...know])), 1);
  assert.equal(firstGroup(groupsOf([part("q", "ask")])), 0);
  assert.equal(openAtFirst(groupsOf([part("when", "do", true), part("x", "do"), part("y", "do"), ...know])), "when");
  assert.equal(openAtFirst(groupsOf([part("when", "do", true), ...know])), null);
});

// Ինչ է անում այս ֆայլը. ստուգում է թեմայի էջի երեք բաժինը (app/church-v3/groups.ts)։
