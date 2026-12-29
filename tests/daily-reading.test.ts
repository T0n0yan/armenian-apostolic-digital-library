import assert from "node:assert/strict";
import test from "node:test";

import { summarizeDailyReading } from "../app/utils/daily-reading";
import { countPsalms } from "../app/utils/psalm-number";

test("օրվա ընթերցում. տոնը և ընթերցումները կարդացվում են գրառման երկու ձևից էլ", () => {
  assert.deepEqual(summarizeDailyReading("28 դեկտեմբերի 2026\n\nՏոն՝ Սուրբ Պետրոս և Սուրբ Պողոս առաքյալների հիշատակության օր։\n\nՕրվա ընթերցանությունները\n\n- Իմաստություն Սողոմոնի 9.13–10.2\n- Բ Տիմոթեոսին 4.1–8\n\nԻմաստություն"), {
    feast: "Սուրբ Պետրոս և Սուրբ Պողոս առաքյալների հիշատակության օր", readings: ["Իմաստություն Սողոմոնի 9.13–10.2", "Բ Տիմոթեոսին 4.1–8"],
  });
  assert.deepEqual(summarizeDailyReading("23 ԴԵԿՏԵՄԲԵՐԻ, 2026\n\nՊԱՀՈՑ ՕՐ\n\nՕրվա ընթերցումները\n- Եսայի 66.18–21"), { feast: "ՊԱՀՈՑ ՕՐ", readings: ["Եսայի 66.18–21"] });
});

test("նույն սաղմոսի ձայնագրությունն ու տեքստը մեկ սաղմոս են", () => {
  const psalm = (id: string, title: string, mediaTitle: string | null = null) => ({ id, title, excerpt: null, preview: { mediaTitle } });
  assert.equal(countPsalms([psalm("a", "Ձայն", "Սաղմոս 77"), psalm("b", "Սաղմոս 77"), psalm("c", "Սաղմոս 78"), psalm("d", "Առանց համարի")]), 3);
});

// Ինչ է անում այս ֆայլը. ստուգում է օրվա ընթերցման ամփոփումը (utils/daily-reading.ts) և սաղմոսների հաշվարկը (utils/psalm-number.ts)։
