import assert from "node:assert/strict";
import test from "node:test";
import { textParts } from "../app/utils/text-parts";

test("«- » տողերը դառնում են ցուցակ, մնացածը՝ պարբերություն", () => {
  assert.deepEqual(textParts("Բերեք՝\n- խաչ\n- նարոտ\nՎերջ։"), [
    { kind: "text", text: "Բերեք՝" },
    { kind: "list", items: ["խաչ", "նարոտ"] },
    { kind: "text", text: "Վերջ։" },
  ]);
  assert.deepEqual(textParts("- Քահանային\n- եպիսկոպոսին"), [{ kind: "list", items: ["Քահանային", "եպիսկոպոսին"] }]);
  assert.deepEqual(textParts("Մեկ տող\nերկրորդ\n\n"), [{ kind: "text", text: "Մեկ տող\nերկրորդ" }]);
  // Գծիկը բառի մեջ ցուցակ չէ
  assert.deepEqual(textParts("8-րդ օրը - կամ 40-րդ"), [{ kind: "text", text: "8-րդ օրը - կամ 40-րդ" }]);
});
