import assert from "node:assert/strict";
import test from "node:test";

import { churchAudioUrl } from "../app/utils/liturgy-text";

test("ձայնագրության հասցեն", () => {
  assert.equal(churchAudioUrl("church/patarag-abc.mp3"), "/church-media/patarag-abc.mp3");
});

test("ժամի անունը", async () => {
  const { isHour } = await import("../app/utils/hymns");
  assert.ok(isHour("night") && !isHour("noon"));
});

// Ինչ է անում այս ֆայլը. ձայնագրության հասցեի և ժամի անվան թեստերը։
