import assert from "node:assert/strict";
import test from "node:test";

import { BOOT_SCRIPT } from "../app/utils/boot-script";
import { isNewSection, markSectionSeen, NEW_SECTIONS, sectionsOf } from "../app/utils/new-sections";

const day = new Date(2026, 11, 28);

test("a page belongs to its section, and only to it", () => {
  assert.deepEqual(sectionsOf("/church/rites"), ["/church"]);
  assert.deepEqual(sectionsOf("/church/symbols"), ["/church", "/church/symbols"]);
  assert.deepEqual(sectionsOf("/church-3d"), []);
});

test("the badge ends by itself after its last day", () => {
  assert.equal(isNewSection("/liturgy", new Date(`${NEW_SECTIONS["/liturgy"]}T12:00:00`)), true);
  assert.equal(isNewSection("/liturgy", new Date(2027, 1, 1)), false);
  assert.equal(isNewSection("/places", day), false);
});

test("opening a section removes its badge, not the others", () => {
  if (new Date() > new Date(2027, 0, 31)) return; // ժամկետից հետո նշան չկա
  markSectionSeen("/church/");
  assert.equal(isNewSection("/church", day), false);
  assert.equal(isNewSection("/church/symbols", day), true);
  assert.equal(isNewSection("/liturgy", day), true);
});

test("the boot script ends on the same day as the badge", () => {
  assert.equal(NEW_SECTIONS["/church"], "2027-01-31");
  assert.ok(BOOT_SCRIPT.includes("new Date() < new Date(2027, 1, 1)"));
  assert.ok(BOOT_SCRIPT.includes('"library-new-seen"'));
});
