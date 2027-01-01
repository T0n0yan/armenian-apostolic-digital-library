import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { runInNewContext } from "node:vm";

import { BOOT_SCRIPT } from "../app/utils/boot-script";
import { FEAST_LITURGY_TO, feastLiturgyOn, HOME_FEASTS, homeFeastNow } from "../app/utils/home-feasts";

const at = (iso: string) => Date.parse(`${iso}+04:00`);

/** Boot-script-ի պայմանը՝ տրված պահին։ */
function bootFeast(now: number) {
  const lines = BOOT_SCRIPT.split("\n");
  const start = lines.findIndex((line) => line.includes("const yerevan ="));
  const root = { dataset: {} as Record<string, string> };
  class FakeDate extends Date { static now() { return now; } }
  runInNewContext(lines.slice(start, start + 2).join("\n"), { root, Date: FakeDate });
  return root.dataset.feast ?? null;
}

test("the pomegranate card shows on 31 December, the Kaghand card on 1 January, Yerevan time, every year", () => {
  const cases: Array<[string, string | null]> = [
    ["2026-12-30T23:59", null], ["2026-12-31T00:00", "nrnorhneq"], ["2026-12-31T23:59", "nrnorhneq"],
    ["2027-01-01T00:00", "kaghand"], ["2027-01-01T23:59", "kaghand"], ["2027-01-02T00:00", null],
    ["2027-01-02T01:00", null], ["2027-06-15T01:00", null], ["2030-12-31T12:00", "nrnorhneq"],
  ];
  for (const [when, id] of cases) {
    assert.equal(homeFeastNow(at(when))?.id ?? null, id, when);
    assert.equal(bootFeast(at(when)), id, `boot script, ${when}`);
  }
});

test("every feast has its image and its own line in the CSS", () => {
  const css = readFileSync(resolve("app/components/feast-card.css"), "utf8");
  for (const feast of HOME_FEASTS) {
    assert.ok(existsSync(resolve(`public${feast.image.src}`)), feast.image.src);
    assert.ok(css.includes(`:root[data-feast="${feast.id}"] .feast-card[data-id="${feast.id}"]`), feast.id);
  }
});

test("the liturgy line leaves the card at 14:00, the same in the boot script", () => {
  assert.equal(feastLiturgyOn(new Date(2027, 0, 1, 0, 0)), true);
  assert.equal(feastLiturgyOn(new Date(2027, 0, 1, 13, 59)), true);
  assert.equal(feastLiturgyOn(new Date(2027, 0, 1, 14, 0)), false);
  assert.ok(BOOT_SCRIPT.includes(`"data-feast-liturgy", hour < ${FEAST_LITURGY_TO}`));
});

// Ինչ է անում այս ֆայլը. ստուգում է գլխավոր էջի տոնական քարտի օրերը, ժամերը և նկարը (utils/home-feasts.ts, boot-script.ts)։
