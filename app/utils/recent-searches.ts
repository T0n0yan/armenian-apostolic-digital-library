/** Վերջին որոնումները՝ միայն այս հեռախոսում, սերվեր չեն գնում։ */
const KEY = "recent-searches";
const KEPT = 6;

export function readRecentSearches(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string").slice(0, KEPT) : [];
  } catch { return []; }
}

/** Հիշվում է միայն ավարտված որոնումը (Enter կամ բացված արդյունք), ոչ թե ամեն տառը։ */
export function keepRecentSearch(query: string) {
  const value = query.trim().replace(/\s+/gu, " ").slice(0, 60);
  if (value.length < 2) return;
  const same = value.toLocaleLowerCase("hy");
  const next = [value, ...readRecentSearches().filter((item) => item.toLocaleLowerCase("hy") !== same)].slice(0, KEPT);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
}

export function clearRecentSearches() {
  try { localStorage.removeItem(KEY); } catch { /* private mode */ }
}

// Ինչ է անում այս ֆայլը. «Վերջին որոնումներս»-ի ցուցակը հեռախոսում. կանչում են components/search/search-start.tsx-ը և search-body.tsx-ը։
