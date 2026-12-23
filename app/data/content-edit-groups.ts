// Ինչ կարող է տերը խմբագրել կոդի տեքստերից (/admin/texts)։ Բազայի ուղեցույցները և ՀՏՀ-ն խմբագրվում են
// իրենց էջերում (/admin/guides, /admin/questions)։
import { CHURCH_SECTIONS } from "./church-sections";
import { ETIQUETTE_TOPICS } from "./etiquette";
import { SITUATIONS } from "./situations";
import { VESSEL_GROUPS } from "../vessels3d/items";

export type EditGroup = { prefix: string; title: string; items: Array<{ id: string; title: string; value: unknown; page: string }> };

export const EDIT_GROUPS: EditGroup[] = [
  {
    prefix: "section:", title: "Բաժինների անուններ և նկարագրություններ (/church)",
    items: CHURCH_SECTIONS.map((item) => ({ id: item.key, title: item.title, value: { title: item.title, intro: item.intro }, page: "/church" })),
  },
  {
    prefix: "situation:", title: "«Ի՞նչ անել, երբ…» իրավիճակները",
    items: SITUATIONS.map((item) => ({ id: item.id, title: item.title, value: item, page: item.home ?? `/church/when/${item.id}` })),
  },
  {
    prefix: "etiquette:", title: "«Վարք եկեղեցում» թեմաները",
    items: ETIQUETTE_TOPICS.filter((topic) => topic.status !== "soon").map((topic) => ({ id: topic.slug, title: topic.title, value: topic, page: `/church/etiquette/${topic.slug}` })),
  },
  {
    prefix: "vessel:", title: "Սրբություններ և սպասք (3D քարտերը)",
    items: VESSEL_GROUPS.map((item) => ({ id: item.key, title: item.title, value: item, page: "/church/symbols" })),
  },
];

/** "situation:birth" → խումբը և առարկան։ */
export function findEditItem(key: string) {
  const group = EDIT_GROUPS.find((item) => key.startsWith(item.prefix));
  const item = group?.items.find((entry) => `${group.prefix}${entry.id}` === key);
  return group && item ? { group, item } : null;
}

// Ինչ է անում այս ֆայլը. կոդի տեքստերի խմբերը տիրոջ խմբագրիչի համար (բաժիններ, իրավիճակներ, «Վարք եկեղեցում», 3D սպասք).
// կանչում են admin-texts.tsx և admin-text.tsx։
