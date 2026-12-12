// Եկեղեցական սպասք՝ 3D-ով («Խորհրդանիշներ և եկեղեցական առարկաներ» էջում)։
// Անունները և բացատրությունները սևագիր են. քահանան պետք է ստուգի (⚑ Ճշտել)։

export type VesselId =
  | "burvar" | "khach" | "skih2" | "masnatup" | "aghavni" | "maghzma" | "kshots" | "chachanch" | "ashtanak" | "khnkaman" | "sapor" | "nshkhar"
  | "khachvar-khachelutyun" | "khachvar-astvatsatsin" | "khachvar-narekatsi";

export type Vessel = { id: VesselId; title: string; text: string; thumb: string };
/** Դեռ 3D չունեցող առարկա՝ ցանկում երևում է անջատված («Շուտով»)։ */
export type SoonVessel = { title: string; thumb?: string };

export const VESSELS: Vessel[] = [
  { id: "burvar", title: "Բուրվառ", thumb: "/vessels/thumbs/burvar.webp",
    text: "Խունկ ծխելու անոթ՝ շղթաներով և զանգուլակներով։ Ներսում վառվում է ածուխը, վրան դրվում է խունկը։ Պտտեք՝ բուրվառը կճոճվի։" },
  { id: "khach", title: "Օրհնության խաչ", thumb: "/vessels/thumbs/khach.webp",
    text: "Ձեռքի խաչ, որով քահանան օրհնում է ժողովրդին։ Կենտրոնում՝ ոսկեզօծ վարդյակ, թևերին՝ խաղողի որթ, ողկույզներ և նռներ, ներքևում՝ երկու ծաղկազարդ թևիկ։ Բռնակը՝ ակոսավոր, ոսկեզօծ գնդով։" },
  { id: "skih2", title: "Սկիհ", thumb: "/vessels/thumbs/skih2.webp",
    text: "Սուրբ Պատարագի բաժակը՝ ոսկեզօծ ներսով։ Զարդերում՝ խաչեր, հրեշտակներ, խաղողի որթ և ողկույզներ, ոտքին՝ հյուսածո նախշ և նռներ։" },
  { id: "masnatup", title: "Մասնատուփ", thumb: "/vessels/thumbs/masnatup.webp",
    text: "Սրբերի մասունքները պահելու արծաթյա տուփ՝ գմբեթավոր կափարիչով և խաչով։ Բացեք կափարիչը՝ ներսը ոսկեզօծ է։" },
  { id: "aghavni", title: "Մյուռոնաթափ աղունիկ", thumb: "/vessels/thumbs/aghavni.webp",
    text: "Արծաթյա աղավնի, որի մեջ պահվում է Սուրբ Մյուռոնը։ Աղավնին Սուրբ Հոգու խորհրդանիշն է. մյուռոնը կտուցից է թափվում։ Մեջքի կափարիչը բացվում է՝ ներսում մյուռոնն է։ ⚑ Ճշտել" },
  { id: "maghzma", title: "Մաղզմա", thumb: "/vessels/thumbs/maghzma.webp",
    text: "Փոքր սկուտեղ, որի վրա Սուրբ Պատարագի ժամանակ դրվում է նշխարը (հաղորդության հացը)։ Ներսը ոսկեզօծ է՝ խաչով և նռներով։ Պտտեք՝ տակի կողմը նույնպես իրական լուսանկարից է։" },
  { id: "kshots", title: "Քշոց", thumb: "/vessels/thumbs/kshots.webp",
    text: "Կլոր սկավառակ՝ սերովբեի պատկերով և զանգուլակներով, ձողի վրա։ Սարկավագները շարժում են այն Պատարագի կարևոր պահերին։ Պտտեք՝ զանգուլակները կշարժվեն։" },
  { id: "chachanch", title: "Ճաճանչ", thumb: "/vessels/thumbs/chachanch.webp",
    text: "Ճառագայթավոր սկավառակ՝ ֆիլիգրանով և գունավոր քարերով, կենտրոնում՝ Խաչելության պատկերը։" },
  { id: "ashtanak", title: "Աշտանակ", thumb: "/vessels/thumbs/ashtanak.webp",
    text: "Բարձր մոմակալ, որ դրվում է Սուրբ Սեղանի վրա կամ մոտ։ Մոմի լույսը խորհրդանշում է Քրիստոսի լույսը։ Հիմքը՝ ութանկյուն, զարդանախշերով, մոմը՝ վառվող։" },
  { id: "khnkaman", title: "Խնկաման", thumb: "/vessels/thumbs/khnkaman.webp",
    text: "Փոքր անոթ՝ ծակոտկեն պատերով, որտեղ խունկ է ծխվում։" },
  { id: "sapor", title: "Սափոր", thumb: "/vessels/thumbs/sapor.webp",
    text: "Արծաթյա սափոր՝ փորագրված զարդերով և խաչով մեդալիոններով։" },
  { id: "nshkhar", title: "Հաղորդության հաց", thumb: "/vessels/thumbs/nshkhar.webp",
    text: "Անթթխմոր հաց՝ վրան խաչ և գրություն։ Պտտեք՝ հետևի կողմը նույնպես իրական լուսանկարից է։" },
  { id: "khachvar-khachelutyun", title: "Խաչվառ՝ Խաչելություն", thumb: "/vessels/thumbs/khachvar-khachelutyun.webp",
    text: "Եկեղեցական դրոշ՝ Քրիստոսի Խաչելության պատկերով։ Տանում են թափորների ժամանակ։" },
  { id: "khachvar-astvatsatsin", title: "Խաչվառ՝ Աստվածածին", thumb: "/vessels/thumbs/khachvar-astvatsatsin.webp",
    text: "Եկեղեցական դրոշ՝ Աստվածածնի և Մանուկ Հիսուսի պատկերով։" },
  { id: "khachvar-narekatsi", title: "Խաչվառ՝ Սբ Գրիգոր Նարեկացի", thumb: "/vessels/thumbs/khachvar-narekatsi.webp",
    text: "Եկեղեցական դրոշ՝ Սուրբ Գրիգոր Նարեկացու պատկերով։" },
];

export const SOON: SoonVessel[] = [
  { title: "Ավետարան" },
];
