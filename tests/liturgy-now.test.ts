import assert from "node:assert/strict";
import test from "node:test";

import { BOOT_SCRIPT } from "../app/utils/boot-script";
import { LITURGY_FROM, LITURGY_TO, liturgyNow } from "../app/utils/liturgy-now";

test("the liturgy card shows on Sundays from 8:00 until 18:00, by the reader's own clock", () => {
  assert.equal(liturgyNow(new Date(2027, 0, 3, 7, 59)), null);
  assert.equal(liturgyNow(new Date(2027, 0, 3, 8, 0)), "Այսօր կիրակի է");
  assert.equal(liturgyNow(new Date(2027, 0, 3, 17, 59)), "Այսօր կիրակի է");
  assert.equal(liturgyNow(new Date(2027, 0, 3, 18, 0)), null);
  assert.equal(liturgyNow(new Date(2027, 0, 4, 10, 0)), null); // երկուշաբթի
});

test("a great feast on a weekday shows it too, by its name", () => {
  assert.equal(liturgyNow(new Date(2027, 0, 6, 9, 0)), "Սուրբ Ծնունդ և Աստվածահայտնություն"); // չորեքշաբթի
  assert.equal(liturgyNow(new Date(2027, 0, 6, 19, 0)), null);
});

test("the boot script uses the same hours", () => {
  assert.ok(BOOT_SCRIPT.includes(`getDay() === 0 && hour >= ${LITURGY_FROM} && hour < ${LITURGY_TO}`));
});
