// Հղման քարտը, երբ կիսվում են կոնկրետ առարկայով (/church/symbols?item=burvar)։ Նկարները՝ scripts/vessels3d/cards.mjs-ից։
import { VESSEL_GROUPS } from "./items";

/** `origin`՝ որ կայքից է բացվել էջը (staging-ի հղումը ցույց է տալիս staging-ի նկարը)։ */
export function vesselCard(search: string, origin = "") {
  const id = new URLSearchParams(search).get("item");
  const group = VESSEL_GROUPS.find((item) => item.variants.some((variant) => variant.id === id));
  const variant = group?.variants.find((item) => item.id === id);
  if (!group || !variant) return null;
  const title = group.variants.length > 1 ? `${group.title}՝ ${variant.label}` : group.title;
  return { title, description: group.text, path: `/church/symbols?item=${variant.id}`, image: `${origin}/og/vessels/${variant.id}.jpg?v=3` };
}

// Ինչ է անում այս ֆայլը. ընտրված 3D առարկայի անունը, նկարագրությունն ու քարտը էջի meta-ի համար. կանչում է church-guide.tsx-ը։
