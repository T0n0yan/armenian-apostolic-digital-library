/** «Եկեղեցիների տեսակները» մասի իրական եկեղեցիները։ `word`՝ ինչ բառով է այն նշված ուղեցույցի տեքստում (տեսակի տողը գտնելու համար)։ */
export type ChurchType = { id: string; name: string; word: string; /** Այսօր կանգուն չէ կամ գմբեթը չկա. մոդելը ենթադրական ամբողջականն է։ */ rebuilt?: boolean };

export const CHURCH_TYPES: readonly ChurchType[] = [
  { id: "etchmiadzin", name: "Մայր Տաճար", word: "Մայր Տաճար" },
  { id: "yereruyk", name: "Երերույք", word: "Երերույք", rebuilt: true },
  { id: "gayane", name: "Սուրբ Գայանե", word: "Գայանե" },
  { id: "aruch", name: "Արուճ", word: "Արուճ", rebuilt: true },
  { id: "mastara", name: "Մաստարա", word: "Մաստարա" },
  { id: "hripsime", name: "Սուրբ Հռիփսիմե", word: "Հռիփսիմե" },
  { id: "karmravor", name: "Կարմրավոր", word: "Կարմրավոր" },
  { id: "zvartnots", name: "Զվարթնոց", word: "Զվարթնոց", rebuilt: true },
];

// Ինչ է անում այս ֆայլը. որ եկեղեցու մոդելն է ցույց տալիս ամեն տեսակը (public/church3d/types). կանչում է app/church-v3/structure.tsx-ը։
