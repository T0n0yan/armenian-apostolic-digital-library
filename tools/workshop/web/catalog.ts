// Մասերի ցուցակը՝ անունը, բացատրությունը, սկզբնական չափերը և որտեղ է նստում։ Նոր մաս ավելացնելը՝ մեկ տող այստեղ և ձևը shapes-ում։
import type { Space, V3 } from "./types";

/** `ground`՝ հատակին, `top`՝ ամենավերևում, `wall`՝ պատին, `hang`՝ կախված։ `fit`՝ չափը վերցնում է տակի պատից։ */
export type Seat = "ground" | "top" | "wall" | "hang";
export type Item = { type: string; space: Space; group: string; name: string; help: string; size: V3; look: string; look2?: string; seat: Seat; need?: boolean; fit?: "roof" | "round" | "around" | "room"; count?: [name: string, first: number, min: number, max: number]; /** Երկու ձևից մեկը (գրվում է `count`-ում)։ */ forms?: readonly (readonly [name: string, count: number])[]; image?: boolean; draw?: boolean; guide?: boolean; lift?: number };
export const GROUPS: Record<Space, readonly [id: string, name: string][]> = {
  out: [["walls", "Պատեր"], ["roof", "Տանիք"], ["dome", "Գմբեթ"], ["holes", "Դուռ, պատուհան"], ["extra", "Զարդեր"], ["guide", "Օգնական"]],
  in: [["walls", "Սենյակ"], ["roof", "Առաստաղ"], ["holes", "Դուռ, պատուհան"], ["altar", "Խորան, բեմ"], ["things", "Իրեր"], ["guide", "Օգնական"]],
};
const SIDES = "Քանի՞ կողմ ունի", ROUND_SQUARE = [["Կլոր", 1], ["Քառակուսի", 4]] as const, ARCH_FLAT = [["Կամարաձև", 1], ["Ուղիղ", 0]] as const;
const out = (group: string, type: string, name: string, help: string, size: V3, look: string, seat: Seat, more: Partial<Item> = {}): Item => ({ space: "out", group, type, name, help, size, look, seat, ...more });
const inn = (group: string, type: string, name: string, help: string, size: V3, look: string, seat: Seat, more: Partial<Item> = {}): Item => ({ space: "in", group, type, name, help, size, look, seat, ...more });

export const ITEMS: readonly Item[] = [
  out("walls", "wall", "Պատեր", "Եկեղեցու մարմինը։ Սկսիր սրանից։", [8, 6, 12], "patch", "ground", { need: true }),
  out("walls", "free", "Գծիր մատով", "Սեղմիր անկյունները գետնին, և պատերը կբարձրանան։", [8, 6, 8], "patch", "ground", { draw: true }),
  out("walls", "round", "Կլոր պատ", "Կլոր կամ բազմանկյուն պատ, օրինակ՝ խորանի դրսի կողմը։", [5, 5, 5], "patch", "ground", { count: [SIDES, 12, 5, 24] }),
  out("walls", "base", "Հիմք", "Աստիճանաձև հիմքը պատերի տակ։", [10, 0.9, 14], "base", "ground", { fit: "around", count: ["Քանի՞ աստիճան", 3, 1, 8] }),
  out("roof", "gable", "Երկթեք տանիք", "Տանիք երկու թեք կողմով։ Ինքը նստում է պատերին։", [8.8, 2.6, 12.8], "roof", "top", { need: true, look2: "patch", fit: "roof" }),
  out("roof", "hip", "Քառաթեք տանիք", "Տանիք չորս թեք կողմով։", [8.8, 2.4, 12.8], "roof", "top", { fit: "roof" }),
  out("roof", "shed", "Միաթեք տանիք", "Տանիք մեկ թեք կողմով, ցածր մասերի համար։", [4, 1.4, 8], "roof", "top", { look2: "patch", fit: "roof" }),
  out("dome", "drum", "Թմբուկ", "Գմբեթի կլոր պատը։ Դիր տանիքի մեջտեղում։", [5, 6, 5], "patch", "top", { count: [SIDES, 12, 6, 24] }),
  out("dome", "cone", "Վեղարաձև գլխիկ", "Սրածայր ծածկը թմբուկի վրա։", [5.6, 4, 5.6], "roof", "top", { fit: "round", count: [SIDES, 12, 6, 24] }),
  out("dome", "umbrella", "Հովանոցաձև գլխիկ", "Ծալքավոր ծածկը թմբուկի վրա։", [5.8, 4, 5.8], "roof", "top", { fit: "round", count: ["Քանի՞ ծալք", 12, 6, 24] }),
  out("dome", "belfry", "Զանգակատուն", "Սյուներով փոքր աշտարակ տանիքի վրա։", [2.6, 4.6, 2.6], "patch", "top", { look2: "roof", count: ["Քանի՞ սյուն", 6, 4, 12] }),
  out("holes", "door", "Դուռ", "Սեղմիր և քաշիր պատի վրայով։", [1.8, 3, 0.45], "wood", "wall", { need: true, look2: "aged", forms: ARCH_FLAT }),
  out("holes", "window", "Պատուհան", "Կամարաձև պատուհան։ Կպչում է պատին։", [0.7, 1.9, 0.4], "glass", "wall", { look2: "aged", lift: 0.42 }),
  out("holes", "window-rect", "Ուղիղ պատուհան", "Ուղղանկյուն պատուհան։", [0.8, 1.5, 0.4], "glass", "wall", { look2: "aged", lift: 0.42 }),
  out("holes", "window-round", "Կլոր պատուհան", "Փոքր կլոր պատուհան, հաճախ՝ վերևում։", [0.9, 0.9, 0.35], "glass", "wall", { look2: "aged", lift: 0.72 }),
  out("holes", "niche", "Խորշ", "Փոս պատի մեջ, առանց ապակու։", [1.3, 4.2, 0.8], "patch", "wall"),
  out("extra", "cross", "Խաչ", "Նստում է ամենաբարձր տեղում։", [0.9, 1.5, 0.15], "gold", "top"),
  out("extra", "khachkar", "Խաչքար", "Քար խաչով։ Կանգնում է գետնին կամ պատի մոտ։", [1.1, 2.2, 0.3], "tuff", "ground"),
  out("extra", "cornice", "Քիվ", "Քարե գոտին պատերի վերևում։", [8.5, 0.4, 12.5], "aged", "top", { fit: "around" }),
  out("extra", "column", "Սյուն", "Սյուն մուտքի կամ սրահի համար։", [0.7, 3.4, 0.7], "aged", "ground", { forms: ROUND_SQUARE }),
  out("extra", "arch", "Կամար", "Առանձին կանգնած կամար, տակը բաց։", [3, 4, 0.7], "aged", "ground"),
  out("extra", "stairs", "Աստիճաններ", "Աստիճաններ դռան առջև։", [2.6, 0.8, 1.6], "base", "ground", { count: ["Քանի՞ աստիճան", 4, 2, 24] }),
  out("extra", "bell", "Զանգ", "Զանգը զանգակատան մեջ։", [0.7, 0.8, 0.7], "gold", "top"),
  out("guide", "photo", "Լուսանկար", "Քո լուսանկարը՝ կողքից նայելու և չափերը համեմատելու։ Մոդելի մեջ չի մնում։", [10, 7, 0.1], "white", "ground", { image: true, guide: true }),
  out("guide", "plan", "Հատակագիծ", "Հատակագիծը գետնին, որ պատերը վրայով գծես։ Մոդելի մեջ չի մնում։", [16, 0.1, 16], "white", "ground", { image: true, guide: true }),

  inn("walls", "room", "Սենյակ", "Չորս պատ և հատակ։ Սկսիր սրանից։", [8, 6, 12], "aged", "ground", { need: true, look2: "marble" }),
  inn("walls", "free-room", "Գծիր մատով", "Սեղմիր անկյունները, և սենյակը կկառուցվի։", [8, 6, 8], "aged", "ground", { draw: true, look2: "marble" }),
  inn("walls", "column", "Սյուն", "Սյուն սենյակի մեջ։", [0.9, 5, 0.9], "aged", "ground", { forms: ROUND_SQUARE }),
  inn("walls", "arch", "Կամար", "Կամար սյուների արանքում։", [3.4, 5.5, 0.8], "aged", "ground"),
  inn("roof", "vault", "Կամարակապ առաստաղ", "Կլորացող առաստաղ։ Ինքը նստում է պատերին։", [8, 3, 12], "aged", "top", { fit: "room" }),
  inn("roof", "ceiling", "Փայտե առաստաղ", "Հարթ առաստաղ՝ գերաններով։", [8, 0.4, 12], "wood", "top", { look2: "wood", fit: "room" }),
  inn("roof", "dome", "Գմբեթ", "Գմբեթը ներսից։", [5, 5, 5], "aged", "top", { count: [SIDES, 16, 8, 24] }),
  inn("holes", "door-in", "Դուռ", "Դուռը ներսից։ Քաշիր պատի վրայով։", [1.8, 3, 0.3], "wood", "wall", { look2: "aged" }),
  inn("holes", "window-in", "Պատուհան", "Լուսավոր պատուհան։", [0.8, 2, 0.5], "light-in", "wall", { look2: "aged", lift: 0.42 }),
  inn("holes", "passage", "Բաց անցում", "Անցում դեպի կողքի սենյակ, առանց դռան։", [1.4, 2.8, 0.5], "aged", "wall", { look2: "aged" }),
  inn("altar", "apse", "Խորան", "Կիսակլոր խորքը պատի մեջ։", [4.6, 5.4, 3], "aged", "wall", { look2: "marble" }),
  inn("altar", "bema", "Բեմ", "Բարձր հարթակը խորանի առջև։", [6, 1, 3], "marble", "ground", { look2: "aged" }),
  inn("altar", "altar", "Սուրբ Սեղան", "Դիր բեմի վրա՝ խորանի մեջտեղում։", [2.4, 1.9, 1.6], "marble", "ground", { look2: "white" }),
  inn("altar", "curtain", "Վարագույր", "Վարագույրը խորանի առջև։", [4.4, 4, 0.12], "red", "ground", { look2: "gold" }),
  inn("altar", "stairs", "Աստիճաններ", "Աստիճաններ դեպի բեմ։", [1.2, 1, 1.4], "marble", "ground", { count: ["Քանի՞ աստիճան", 4, 2, 24] }),
  inn("things", "icon", "Սրբապատկեր", "Ընտրիր քո լուսանկարը, այն կկախվի պատին։", [1.2, 1.6, 0.08], "gold", "wall", { image: true, lift: 0.28 }),
  inn("things", "chandelier", "Ջահ", "Կախվում է վերևից։", [1.8, 2, 1.8], "gold", "hang", { count: ["Քանի՞ մոմ", 12, 4, 30] }),
  inn("things", "candles", "Մոմավառության սեղան", "Սեղան՝ մոմերով։", [1.2, 1, 0.6], "iron", "ground"),
  inn("things", "candlestick", "Աշտանակ", "Բարձր մոմակալ։", [0.36, 1.5, 0.36], "gold", "ground"),
  inn("things", "lectern", "Գրակալ", "Գրքի բարձր տակդիր։", [0.6, 1.3, 0.5], "wood", "ground"),
  inn("things", "font", "Մկրտության ավազան", "Քարե ավազան։", [0.9, 1.1, 0.9], "marble", "ground"),
  inn("things", "bench", "Նստարան", "Փայտե նստարան։", [2.4, 0.95, 0.5], "wood", "ground"),
  inn("things", "rug", "Գորգ", "Գորգ հատակին։", [1.6, 0.02, 5], "red", "ground", { look2: "gold" }),
  inn("things", "cross", "Խաչ", "Պարզ խաչ։", [0.35, 0.6, 0.06], "gold", "ground"),
  inn("guide", "photo", "Լուսանկար", "Քո լուսանկարը՝ չափերը համեմատելու։ Մոդելի մեջ չի մնում։", [6, 4, 0.1], "white", "ground", { image: true, guide: true }),
  inn("guide", "plan", "Հատակագիծ", "Հատակագիծը հատակին։ Մոդելի մեջ չի մնում։", [16, 0.1, 16], "white", "ground", { image: true, guide: true }),
];
const KEYS = new Map(ITEMS.map((item) => [`${item.space}:${item.type}`, item]));
export const itemOf = (space: Space, type: string) => KEYS.get(`${space}:${type}`);

/** Քայլերը՝ ինչից սկսել։ `need`՝ առանց դրա եկեղեցի չի ստացվի, մնացածը՝ եթե իսկական եկեղեցին ունի։ */
export const STEPS: Record<Space, readonly { name: string; group: string; types: readonly string[]; need?: boolean }[]> = {
  out: [
    { name: "Պատեր", group: "walls", types: ["wall", "free", "round"], need: true }, { name: "Տանիք", group: "roof", types: ["gable", "hip", "shed"], need: true },
    { name: "Դուռ", group: "holes", types: ["door"], need: true }, { name: "Պատուհաններ", group: "holes", types: ["window", "window-rect", "window-round"] },
    { name: "Գմբեթ", group: "dome", types: ["drum", "cone", "umbrella"] }, { name: "Զանգակատուն", group: "dome", types: ["belfry"] }, { name: "Խաչ", group: "extra", types: ["cross"] },
  ],
  in: [
    { name: "Սենյակ", group: "walls", types: ["room", "free-room"], need: true }, { name: "Խորան", group: "altar", types: ["apse"] }, { name: "Բեմ", group: "altar", types: ["bema"] }, { name: "Սուրբ Սեղան", group: "altar", types: ["altar"] },
    { name: "Դուռ և պատուհաններ", group: "holes", types: ["door-in", "window-in"] }, { name: "Առաստաղ", group: "roof", types: ["vault", "ceiling", "dome"] }, { name: "Սրբապատկերներ", group: "things", types: ["icon"] },
  ],
};

// Ինչ է անում այս ֆայլը. մասերի և քայլերի ցուցակը. կարդում են place.ts-ը, tray.tsx-ը, inspector.tsx-ը, steps.tsx-ը։
