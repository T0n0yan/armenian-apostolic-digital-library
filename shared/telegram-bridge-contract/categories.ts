/** Կայքի հիմնական բաժինները (Telegram-ի թեմաներից) և թեմայի անունից բաժինը գտնելը։ */

export const CONTENT_CATEGORIES = [
  { id: "category_saints_lives", slug: "saints-lives", name: "Սրբերի կյանքը", defaultSort: "title-asc" },
  { id: "category_gospel_teachings", slug: "gospel-teachings", name: "Ավետարանի ուսուցում", defaultSort: "manual" },
  { id: "category_psalms", slug: "psalms", name: "Սաղմոսներ", defaultSort: "number-asc" },
  { id: "category_daily_readings", slug: "daily-readings", name: "Օրվա ընթերցումներ", defaultSort: "date-desc" },
  { id: "category_bible_questions", slug: "bible-questions", name: "Հարցեր Աստվածաշնչից", defaultSort: "title-asc" },
  { id: "category_prayers", slug: "prayers", name: "Աղոթքներ", defaultSort: "title-asc" },
] as const;

export type ContentCategoryId = (typeof CONTENT_CATEGORIES)[number]["id"];
export type CategorySort = (typeof CONTENT_CATEGORIES)[number]["defaultSort"];

export function categoryById(id: string | null | undefined) {
  return CONTENT_CATEGORIES.find((category) => category.id === id) ?? null;
}

function normalizeCategoryName(value: string) {
  return value.normalize("NFC").trim().toLocaleLowerCase("hy");
}

/** Maps a dynamic Telegram topic to a known content category by ID, then by its display name. */
export function resolveContentCategoryId(id: string | null | undefined, name?: string | null): ContentCategoryId | null {
  const byId = categoryById(id);
  if (byId) return byId.id;
  if (!name) return null;
  const normalized = normalizeCategoryName(name);
  const exact = CONTENT_CATEGORIES.find((category) => normalizeCategoryName(category.name) === normalized);
  if (exact) return exact.id;
  // A topic renamed in Telegram («Սրբերի վարքը», «Սուրբերի կյանքը», «Աղոթագիրք»…) keeps its section
  // by its key word.
  return CATEGORY_KEYWORDS.find(([, pattern]) => pattern.test(normalized))?.[0] ?? null;
}

const CATEGORY_KEYWORDS: Array<[ContentCategoryId, RegExp]> = [
  ["category_psalms", /սաղմոս/u],
  ["category_prayers", /աղոթ|աղօթ/u],
  ["category_saints_lives", /սրբ|սուրբ|վարք/u],
  ["category_gospel_teachings", /ավետարան|աւետարան/u],
  ["category_bible_questions", /հարց|վիկտորին/u],
  ["category_daily_readings", /ընթերց|օրվա|օրուայ|տոնացույց/u],
];

// Ինչ է անում այս ֆայլը. կայքի 6 հիմնական բաժինների ցանկը և Telegram-ի թեմայի id-ով/անունով բաժինը գտնելը։
// Կանչվում է `shared/telegram-bridge-contract.ts` մուտքի միջոցով (կայք, համաժամեցում, թեստեր)։
