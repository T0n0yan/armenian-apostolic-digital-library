import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { STYLE_GUARD_SCRIPT } from "../app/utils/update-guard";

test("Ոճերի պաշտպանությունը դրված է ոճերի հղումներից առաջ", () => {
  const root = readFileSync("app/root.tsx", "utf8");
  const guard = root.indexOf("__html: STYLE_GUARD_SCRIPT");
  assert.ok(guard > 0 && guard < root.indexOf("<Links />"));
});

test("Պաշտպանության script-ը ճիշտ JavaScript է և HTML-ը չի փակում", () => {
  assert.doesNotThrow(() => new Function(STYLE_GUARD_SCRIPT));
  assert.ok(!/<\/script/iu.test(STYLE_GUARD_SCRIPT));
});

// Ինչ է անում այս ֆայլը. ստուգում է կայքի թարմացման պահի պաշտպանությունը (app/utils/update-guard.ts)։
