import { resolveContentCategoryId } from "../../shared/telegram-bridge-contract";

/** «Սրբավայրեր»-ի տեղը բաժինների մեջ՝ աղոթքներից և սաղմոսներից հետո. նույնը գլխավորում և մենյուում։ */
export function placesPosition(categories: { id: string; name?: string | null }[]) {
  const kinds: string[] = categories.map((category) => String(resolveContentCategoryId(category.id, category.name ?? "")));
  const after = Math.max(kinds.indexOf("category_prayers"), kinds.indexOf("category_psalms"));
  return after < 0 ? categories.length : after + 1;
}

// Ինչ է անում այս ֆայլը. բաժինների ընդհանուր հերթականությունը. կանչում են routes/home.tsx-ը և components/site-nav.tsx-ը։
