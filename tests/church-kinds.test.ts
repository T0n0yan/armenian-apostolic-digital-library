import assert from "node:assert/strict";
import { test } from "node:test";
import { churchKinds } from "../app/church-v3/church-kinds";

const TEXT = `Հիմնական ձևը խաչաձև է։
Մայր Տաճար — Էջմիածնատիպ (քառախորան)
- Ինչ է. Քառակուսի հատակագծով տաճար։
- Ինչո՞ւ հենց այդպես. Ամուր է։
Սուրբ Խաչ (Ապարան) — Բազիլիկ
- Երկարավուն, առանց գմբեթի։
Ուրիշ տեսակներ
- Փոքր խաչաձև՝ դրսից էլ խաչի ձև ունի (Կարմրավոր, Լմբատավանք)`;

test("Տեսակների տեքստից ամեն եկեղեցի ստանում է իր նկարագրությունը", () => {
  const { intro, kinds, others } = churchKinds(TEXT);
  assert.equal(intro, "Հիմնական ձևը խաչաձև է։");
  assert.deepEqual(kinds.map((item) => [item.church, item.kind]), [["Մայր Տաճար", "Էջմիածնատիպ (քառախորան)"], ["Սուրբ Խաչ (Ապարան)", "Բազիլիկ"]]);
  assert.deepEqual(kinds[0].facts, [{ label: "Ինչ է", text: "Քառակուսի հատակագծով տաճար։" }, { label: "Ինչո՞ւ հենց այդպես", text: "Ամուր է։" }]);
  assert.deepEqual(kinds[1].facts, [{ label: "", text: "Երկարավուն, առանց գմբեթի։" }]);
  assert.equal(others.length, 1);
});

test("Հին, առանց վերնագրերի տեքստն էլ չի կոտրվում", () => {
  assert.deepEqual(churchKinds("Ներածություն\n- Բազիլիկ՝ երկարավուն"), { intro: "Ներածություն", kinds: [], others: ["Բազիլիկ՝ երկարավուն"] });
});

// Ինչ է անում այս ֆայլը. ստուգում է եկեղեցիների տեսակների տեքստի բաժանումը (app/church-v3/church-kinds.ts)։
