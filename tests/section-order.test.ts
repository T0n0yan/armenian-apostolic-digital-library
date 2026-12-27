import assert from "node:assert/strict";
import test from "node:test";

import { placesPosition } from "../app/utils/section-order";

const named = (...names: string[]) => names.map((name, index) => ({ id: `topic-${index}`, name }));

test("the places come right after prayers and psalms", () => {
  assert.equal(placesPosition(named("Ավետարանի ուսուցում", "Աղոթքներ", "Սաղմոսներ", "Սրբերի վարքը")), 3);
  assert.equal(placesPosition(named("Ավետարանի ուսուցում")), 1);
  assert.equal(placesPosition([]), 0);
});
