import { env } from "cloudflare:workers";
import { redirect } from "react-router";
import { getOptionalTelegramUser } from "../auth/telegram-user.server";
import { CHURCH_GROUP, materialRow } from "../utils/site-find";
import { sectionPath } from "../utils/material-path";
import { searchCorrection } from "../utils/search-help";
import { searchValidation } from "../utils/search-validation";
import { listActiveCategories } from "./categories.server";
import { searchSavedMaterialNotes } from "./saved-materials.server";
import { recordSearchAggregate, searchAnalyticsSecret } from "./search-analytics.server";
import { searchVocabulary } from "./search-correction.server";
import { searchMaterials } from "./search-materials.server";
import { recordMiss } from "./search-misses.server";
import { savedToSearchMaterial } from "./search-notes.server";
import { resolveSearchQuery } from "./search-query.server";

/**
 * Ուղիղ բացված /search?q=… էջի առաջին արդյունքը, որ հղումով եկածը չսպասի (հետո հեռախոսն ինքն է որոնում)։
 * Հին `category` հղումը՝ առանց բառի տանում է բաժնի էջ, բառով՝ ընտրում է այդ բաժնի կոճակը։
 */
export async function searchPage(request: Request) {
  const url = new URL(request.url);
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  const section = (url.searchParams.get("category") ?? "").slice(0, 80);
  const category = section ? (await listActiveCategories(env.DB, false, request.signal)).find((item) => item.id === section) : undefined;
  if (category && !query) throw redirect(sectionPath(category));
  const empty = { query, group: category?.name ?? (section === "church" ? CHURCH_GROUP : ""), server: null };
  if (!query || searchValidation(query, true)) return empty;

  const [user, resolved] = await Promise.all([getOptionalTelegramUser(request), resolveSearchQuery(env.DB, query)]);
  const [page, saved] = await Promise.all([
    searchMaterials(env.DB, { query, categoryId: "", scope: "library", dateFrom: "", dateTo: "" }, null, 20, resolved, request.signal),
    user ? searchSavedMaterialNotes(env.DB, user.id, resolved, request.signal) : [],
  ]);
  const { redirectTo } = searchCorrection(url, page.materials, await searchVocabulary(env.DB).catch(() => null));
  if (redirectTo) throw redirect(redirectTo);

  const total = page.materials.length + saved.length;
  const secret = searchAnalyticsSecret(env);
  // «Ինչ էին փնտրում ու չգտան» (անանուն, միայն բառը)՝ ադմինում /admin/questions։
  if (!total) await recordMiss(resolved.normalized, "library");
  if (secret) await recordSearchAggregate(env.DB, resolved.normalized, "", total, secret).catch(() => console.warn(JSON.stringify({ event: "search_analytics_write", outcome: "error" })));
  return { ...empty, server: { query, materials: page.materials, notes: saved.map((item, place) => materialRow(savedToSearchMaterial(item), place, query)) } };
}

// Ինչ է անում այս ֆայլը. /search էջի տվյալները սերվերում. կանչում է routes/search.tsx-ը։
