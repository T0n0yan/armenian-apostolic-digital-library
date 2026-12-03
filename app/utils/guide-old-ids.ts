// Ուղեցույցների բլոկների հին (լատինատառ հայերեն) id-ները → նոր անգլերեն id-ները (migration 0071)։
// Կանոն (տիրոջ որոշում, 2026-11-30). հասկացությունները՝ անգլերեն, հատուկ անունները՝ լատինատառ։
// Հին հասցեն (/church/sacraments/mkrtutyun) 301-ով տանում է նորին։
export const GUIDE_OLD_IDS: Record<string, Record<string, string>> = {
  sacraments: {
    mkrtutyun: "baptism",
    droshm: "chrismation",
    apashkharutyun: "penance",
    haghordutyun: "communion",
    psak: "matrimony",
    "karg-hivandats": "anointing-of-the-sick",
    dzernadrutyun: "ordination",
  },
  remembrance: {
    yotnorek: "seventh-day",
    karasunk: "fortieth-day",
    tarelits: "anniversary",
    hogehangist: "requiem",
  },
  hours: {
    gisherayin: "night",
    aravotyan: "morning",
    arevagal: "sunrise",
    errord: "third-hour",
    vetserord: "sixth-hour",
    innerord: "ninth-hour",
    yerekoyan: "evening",
    khaghaghakan: "peace",
    hangstyan: "rest",
  },
  symbols: {
    khach: "cross",
    skih: "chalice",
    nshkhar: "wafer",
    burvar: "censer",
    kshots: "liturgical-fan",
    khachvar: "banner",
    varagujr: "curtain",
    myuron: "chrism",
    masnatup: "reliquary",
    ashtanak: "candlestick",
    srbapatker: "icon",
    grakal: "lectern",
  },
  fasting: { shabatapahk: "fasting-weeks" },
  feasts: { taghavar: "major-feasts" },
  rites: { jrorhnek: "blessing-of-water", khaghoghorhnek: "blessing-of-grapes" },
  structure: { bem: "bema", avandatun: "sacristy", gavit: "narthex" },
  clergy: {
    sarkavag: "deacon",
    kahana: "priest",
    yepiskopos: "bishop",
    arkepiskopos: "archbishop",
    katoghikos: "catholicos",
  },
};

/** Հին id-ի նոր տարբերակը, եթե կա։ */
export function newGuideBlockId(section: string, id: string): string | undefined {
  return GUIDE_OLD_IDS[section]?.[id];
}
