import assert from "node:assert/strict";
import test from "node:test";

import { churchAudioUrl } from "../app/utils/liturgy-text";

test("ձայնագրության հասցեն", () => {
  assert.equal(churchAudioUrl("church/patarag-abc.mp3"), "/church-media/patarag-abc.mp3");
});

test("շարականների ֆիլտրը", async () => {
  const { filterHymns, isHour } = await import("../app/utils/hymns");
  const hymns = [{ feast: "Զատիկ", hour: "morning" as const, mode: "Ա ձայն" }, { feast: "Ծնունդ", hour: "" as const, mode: "Բ կողմ" }];
  assert.equal(filterHymns(hymns, {}).length, 2);
  assert.equal(filterHymns(hymns, { feast: "Զատիկ", hour: "morning" }).length, 1);
  assert.equal(filterHymns(hymns, { mode: "Գ ձայն" }).length, 0);
  assert.ok(isHour("night") && !isHour("noon"));
});

// Ինչ է անում այս ֆայլը. ձայնագրության հասցեի և շարականների ֆիլտրի թեստերը։
