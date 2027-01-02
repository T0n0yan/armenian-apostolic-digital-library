// Որտեղ է կանգնած ամեն եկեղեցին և ուր է նայում խորանը. արևի և եղանակի հաշվարկի համար։

/**
 * `faces`՝ խորանի ուղղությունը (աստիճան, 90՝ ուղիղ արևելք)։ Տեղերն ու ուղղությունները չափված են OpenStreetMap-ի շենքերի
 * եզրագծերից (2026-12-27)։ Նարեկացու եզրագիծը քարտեզում չկա, Զվարթնոցինը կլոր է, այդ երկուսը 90 են։
 */
export type ChurchPlace = { latitude: number; longitude: number; faces: number };

export const CHURCH_PLACES: Readonly<Record<string, ChurchPlace>> = {
  etchmiadzin: { latitude: 40.1618, longitude: 44.2911, faces: 86 },
  narekatsi: { latitude: 40.1473, longitude: 44.0337, faces: 90 },
  "surb-khach": { latitude: 40.5934, longitude: 44.3567, faces: 107 },
  tsitsernavank: { latitude: 39.6444, longitude: 46.4079, faces: 88 },
  gayane: { latitude: 40.1575, longitude: 44.2918, faces: 85 },
  hripsime: { latitude: 40.167, longitude: 44.3096, faces: 104 },
  mastara: { latitude: 40.4518, longitude: 43.884, faces: 89 },
  zvartnots: { latitude: 40.1603, longitude: 44.3366, faces: 90 },
  lusavorich: { latitude: 40.1721, longitude: 44.5169, faces: 90 },
  tegher: { latitude: 40.3453, longitude: 44.2399, faces: 91 },
  noravank: { latitude: 39.6847, longitude: 45.2327, faces: 90 },
  "khor-virap": { latitude: 39.8784, longitude: 44.5764, faces: 110 },
  shoghakat: { latitude: 40.1681, longitude: 44.3048, faces: 90 },
  sevanavank: { latitude: 40.5639, longitude: 45.0108, faces: 90 },
  tatevi: { latitude: 39.3794, longitude: 46.2503, faces: 90 },
  geghard: { latitude: 40.1404, longitude: 44.8185, faces: 90 },
  hreshtakapetats: { latitude: 40.1626, longitude: 44.2935, faces: 90 },
  haghpat: { latitude: 41.0936, longitude: 44.7115, faces: 85 },
  haghartsin: { latitude: 40.8019, longitude: 44.891, faces: 99 },
  goshavank: { latitude: 40.73, longitude: 44.9975, faces: 74 },
  saghmosavank: { latitude: 40.3806, longitude: 44.3968, faces: 93 },
  hovhannavank: { latitude: 40.3396, longitude: 44.3887, faces: 91 },
  sanahin: { latitude: 41.087, longitude: 44.6663, faces: 91 },
  odzun: { latitude: 41.0509, longitude: 44.6165, faces: 81 },
  kecharis: { latitude: 40.5339, longitude: 44.7162, faces: 84 },
  marmashen: { latitude: 40.8428, longitude: 43.7558, faces: 76 },
  harich: { latitude: 40.6064, longitude: 43.9996, faces: 73 },
  makaravank: { latitude: 40.9738, longitude: 45.1271, faces: 81 },
  vahramashen: { latitude: 40.3877, longitude: 44.2285, faces: 61 },
  karmravor: { latitude: 40.2997, longitude: 44.3655, faces: 90 },
  akhtala: { latitude: 41.1506, longitude: 44.7645, faces: 70 },
  kobayr: { latitude: 41.005, longitude: 44.6349, faces: 92 },
  mkrtaran: { latitude: 40.1626, longitude: 44.2911, faces: 101 },
};

/** Բոլոր եկեղեցիների մոտ ժամը նույնն է (UTC+4)։ */
export const CHURCH_ZONE = "Asia/Yerevan";

// Ինչ է անում այս ֆայլը. եկեղեցիների կոորդինատները. կանչում է sun-path.ts-ը։
