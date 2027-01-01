/** Որ սրբավայրն ունի 3D մոդել. սրբավայրի id → մոդելի id (app/church3d/types.ts)։ Նորն ավելացնելիս՝ մեկ տող այստեղ։ */
export const PLACE_MODELS: Readonly<Record<string, string>> = {
  "surb-gayane-ekeghetsi": "gayane",
  "ejmiatsni-mayr-tachar": "etchmiadzin",
  "surb-hripsime-ekeghetsi": "hripsime",
  "zvartnots-tachar": "zvartnots",
  "surb-yovhannes-ekeghetsi": "mastara",
  tegher: "tegher",
  "srbots-hreshtakapetats-ekeghetsi": "hreshtakapetats",
  "s-vardan-ev-s-hovhannes-mkrtich": "mkrtaran",
  "surb-grigor-lusavorich-ekeghetsi": "lusavorich",
  "surb-grigor-narekatsi-ekeghetsi-2": "narekatsi",
};

export const placeModel = (placeId: string) => Object.hasOwn(PLACE_MODELS, placeId) ? PLACE_MODELS[placeId] : undefined;

// Ինչ է անում այս ֆայլը. սրբավայրի և 3D մոդելի կապը. կարդում են components/places/church-3d.tsx-ը և scripts/place-cards/list.ts-ը։
