// Որ սրբավայրերն ունեն նկարված հղման քարտ։ Նոր լուսանկար կամ մոդել ավելացնելիս՝ մեկ տող այստեղ, հետո աշխատեցնել cards.ts-ը։

/** 3D մոդելով։ */
export { PLACE_MODELS as MODELS } from "../../app/data/place-models";

/**
 * Լուսանկարով. որտեղ է դրվում նկարը 1200×630 քարտի վրա՝ [ձախից, վերևից, լայնություն]։ Ընտրված է աչքով,
 * որ խաչն ու գմբեթը երևան, իսկ եկեղեցին լինի քարտեզից աջ։ Տաթևը չկա. լուսանկարի իրավունքը դեռ պարզ չէ։
 */
export const PHOTOS: Record<string, [left: number, top: number, width: number]> = {
  "khor-virap": [440, -345, 760],
  "surb-katoghike-ekeghetsi": [600, -112, 600],
  "surb-ghazar": [600, -128, 600],
  gndevank: [640, -140, 560],
  "khoranashat-vank": [560, -30, 640],
  "ekeghetsi-surb-astvatsatsin-sardarapat": [400, -8, 860],
  "surb-errordutyun-ekeghetsi": [600, -130, 600],
  "surb-hovhannes-mkrtich-ekeghetsi": [330, -230, 1300],
  "surb-hovhannes-ekeghetsi-arinj": [440, -210, 760],
  "surb-sargis-ekeghetsi": [420, -370, 900],
};

// Ինչ է անում այս ֆայլը. սրբավայրերի հղման քարտերի ցանկը. կարդում է cards.ts-ը։
