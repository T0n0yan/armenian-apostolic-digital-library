import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { BOOT_SCRIPT } from "../app/utils/boot-script";
import { sundayToAsk } from "../app/utils/liturgy";
import { SATURDAY_FROM, SUNDAY_TO, liturgyNow } from "../app/utils/liturgy-now";

test("քարտը երևում է շաբաթ 18:00-ից մինչև կիրակի 15:00՝ մարդու սարքի ժամով", () => {
  assert.equal(liturgyNow(new Date(2027, 0, 2, 17, 59)), null); // շաբաթ
  assert.equal(liturgyNow(new Date(2027, 0, 2, 18, 0)), "Վաղը կիրակի է");
  assert.equal(liturgyNow(new Date(2027, 0, 2, 23, 59)), "Վաղը կիրակի է");
  assert.equal(liturgyNow(new Date(2027, 0, 3, 0, 0)), "Այսօր կիրակի է");
  assert.equal(liturgyNow(new Date(2027, 0, 3, 14, 59)), "Այսօր կիրակի է");
  assert.equal(liturgyNow(new Date(2027, 0, 3, 15, 0)), null);
  assert.equal(liturgyNow(new Date(2027, 0, 4, 10, 0)), null); // երկուշաբթի
});

test("a great feast on a weekday shows it too, by its name", () => {
  assert.equal(liturgyNow(new Date(2027, 0, 6, 9, 0)), "Սուրբ Ծնունդ և Աստվածահայտնություն"); // չորեքշաբթի
  assert.equal(liturgyNow(new Date(2027, 0, 6, 19, 0)), null);
});

test("the boot script uses the same hours", () => {
  assert.ok(BOOT_SCRIPT.includes(`(weekday === 6 && hour >= ${SATURDAY_FROM}) || (weekday === 0 && hour < ${SUNDAY_TO})`));
});

test("ծանուցման cron-ը նույնն է wrangler-ում և Worker-ում, և այդ պահին հարցն արդեն բաց է", () => {
  const cron = /SUNDAY_CRON = "(\d+) (\d+) \* \* SUN"/u.exec(readFileSync("workers/app.ts", "utf8"));
  assert.ok(cron);
  assert.equal(readFileSync("wrangler.jsonc", "utf8").split(`"${cron[1]} ${cron[2]} * * SUN"`).length - 1, 2);
  assert.equal(sundayToAsk(Date.UTC(2027, 0, 3, Number(cron[2]), Number(cron[1]))), "2027-01-03");
});

// Ինչ է անում այս ֆայլը. ստուգում է Պատարագի քարտի և կիրակնօրյա հարցի ժամերը։
