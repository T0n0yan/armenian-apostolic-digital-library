import assert from "node:assert/strict";
import test from "node:test";
import { applyTextEdit, applyTextEdits, textFields } from "../app/utils/content-edits";

const icon = () => null;
const base = { id: "birth", icon, title: "Երեխա է ծնվել", steps: ["Ա", "Բ", "Գ"], rules: [{ id: "x", what: "Հին" }, { id: "y", what: "Մյուս" }] };

test("Տեքստերի խմբագրում. դաշտերը՝ առանց id/icon-ի, ցուցակի վերջում՝ նոր տող", () => {
  const paths = textFields(base).map((field) => field.path);
  assert.deepEqual(paths, ["title", "steps.0", "steps.1", "steps.2", "steps.+", "rules.#x.what", "rules.#y.what"]);
});

test("Տեքստերի խմբագրում. փոխել, ջնջել, ավելացնել, պատկերակը մնում է", () => {
  const edited = applyTextEdit(base, { title: "Նոր", "steps.1": "", "steps.+0": "Դ", "rules.#y.what": "Փոխված", "rules.#zz.what": "չկա" });
  assert.equal(edited.title, "Նոր");
  assert.deepEqual(edited.steps, ["Ա", "Գ", "Դ"]);
  assert.equal(edited.rules[1].what, "Փոխված");
  assert.equal(edited.icon, icon);
  assert.deepEqual(base.steps, ["Ա", "Բ", "Գ"]);
});

test("Տեքստերի խմբագրում. ցուցակում՝ միայն իր բանալիով", () => {
  const items = applyTextEdits([base, { ...base, id: "other" }], { "situation:other": { title: "Ուրիշ" } }, "situation:", (item) => item.id);
  assert.deepEqual(items.map((item) => item.title), ["Երեխա է ծնվել", "Ուրիշ"]);
});
