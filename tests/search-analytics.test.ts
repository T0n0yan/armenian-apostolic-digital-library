import assert from "node:assert/strict";
import test from "node:test";

import { searchAnalyticsSecret } from "../app/data/search-analytics.server";

test("որոնման վիճակագրություն. սեփական բանալին առաջնային է", () => {
  assert.equal(searchAnalyticsSecret({ SEARCH_ANALYTICS_SECRET: "new", TELEGRAM_BRIDGE_SHARED_SECRET: "old" }), "new");
});

test("որոնման վիճակագրություն. սեփականը չկա՝ հինն է աշխատում", () => {
  assert.equal(searchAnalyticsSecret({ TELEGRAM_BRIDGE_SHARED_SECRET: "old" }), "old");
  assert.equal(searchAnalyticsSecret({ SEARCH_ANALYTICS_SECRET: "  ", TELEGRAM_BRIDGE_SHARED_SECRET: "old" }), "old");
});

test("որոնման վիճակագրություն. բանալի չկա՝ ոչինչ չի հաշվվում", () => {
  assert.equal(searchAnalyticsSecret({}), undefined);
  assert.equal(searchAnalyticsSecret({ SEARCH_ANALYTICS_SECRET: "" }), undefined);
});

// ── Ինչ է անում այս ֆայլը ──
// Ստուգում է, որ որոնման վիճակագրությունը ընտրում է ճիշտ բանալին.
// SEARCH_ANALYTICS_SECRET → պահուստ՝ TELEGRAM_BRIDGE_SHARED_SECRET → ոչինչ։
