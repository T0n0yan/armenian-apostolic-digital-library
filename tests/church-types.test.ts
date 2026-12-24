import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { computeHotspots } from "../app/church3d/model";
import { TEMPLATES } from "../app/church3d/templates";
import { CHURCH_TYPES } from "../app/church3d/types";

/** Նույն կապը, ինչ inside-stage.tsx-ի INSIDE_SPOT-ը (այն .tsx է և բեռնում է React)։ */
const INSIDE = { altar: "khoran", bema: "bem", curtain: "varaguyr", dask: "das", atyan: "atyan", nave: "nav", sacristy: "avandatun", font: "avazan", dome: "gmbet", narthex: "gavit" } as Record<string, string>;

test("Ամեն եկեղեցի ունի դրսի մոդել և ներսի ձևանմուշ", () => {
  for (const church of CHURCH_TYPES) {
    assert.ok(existsSync(`public/church3d/types/${church.id}.glb`), church.id);
    assert.ok(TEMPLATES.some((item) => item.id === church.inside), `${church.id} → ${church.inside}`);
  }
});

test("Եկեղեցու տակ գրված ամեն մասը երևում է նրա մոդելի վրա", () => {
  for (const church of CHURCH_TYPES) {
    const spots = new Set(computeHotspots(TEMPLATES.find((item) => item.id === church.inside)!).map((spot) => spot.id));
    for (const part of church.parts) assert.ok(part in church.outside || spots.has(INSIDE[part]), `${church.name}՝ ${part}`);
    for (const part of Object.keys(church.outside)) assert.ok(church.parts.includes(part), `${church.name}՝ ${part}`);
  }
});

// Ինչ է անում այս ֆայլը. ստուգում է «Եկեղեցու կառուցվածքը» էջի եկեղեցիների ցանկը (app/church3d/types.ts)։
