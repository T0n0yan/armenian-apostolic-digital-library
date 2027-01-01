import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { CHURCH_TYPES } from "../app/church3d/types";
import { PLACE_MODELS, placeModel } from "../app/data/place-models";

test("Սրբավայրի ամեն մոդել կա դիտիչում և ունի նկար", () => {
  for (const [place, model] of Object.entries(PLACE_MODELS)) {
    assert.ok(CHURCH_TYPES.some((church) => church.id === model), `${place} → ${model}`);
    assert.ok(existsSync(`public/og/churches/${model}-day.jpg`), model);
  }
});

test("Մոդել չունեցող սրբավայրը նշան և կոճակ չունի", () => {
  assert.equal(placeModel("gndevank"), undefined);
  assert.equal(placeModel("constructor"), undefined);
});

// Ինչ է անում այս ֆայլը. ստուգում է սրբավայրերի և 3D մոդելների կապը (app/data/place-models.ts)։
