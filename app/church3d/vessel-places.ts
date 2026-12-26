// Մեր սպասքի մոդելների տեղերը եկեղեցու ներսում (առանց three.js-ի)։
import { computeHotspots, type ChurchModel, type Hotspot, type Item, type ItemType } from "./model";

export type VesselPlace = {
  /** Կետի id-ն տեսարանում («vessel:skih2:0»)։ */
  spot: string;
  /** Առարկան սպասքի էջում (`/church/symbols?item=…`), նաև ֆայլի անունը (`vessels/<id>.glb`)։ */
  vessel: string;
  /** Տակի կետը (մետր) և պտույտը (աստիճան)։ */
  at: readonly [number, number, number];
  rot: number;
  /** Իրական բարձրությունը (մետր)։ */
  height: number;
  item?: Item;
};

/** Ձևանմուշի պարզ պարագան → մեր մոդելը և նրա իրական բարձրությունը։ */
const VESSELS: Partial<Record<ItemType, { vessel: string; height: number }>> = {
  chalice: { vessel: "skih2", height: 0.34 },
  fan: { vessel: "kshots", height: 0.95 },
  candlestick: { vessel: "ashtanak", height: 1.6 },
  censer: { vessel: "burvar", height: 0.95 },
  lectern: { vessel: "grakal", height: 1.3 },
};
/** Մյուռոնաթափ աղավնին՝ ավազանի կողքին, քարե պատվանդանի վրա (տիրոջ խնդրանք, 2026-12-26)։ */
export const DOVE = { vessel: "aghavni", height: 0.44, at: [-6.6, 1.02, 3.65] as const, rot: 90 };

/** Ձևանմուշը՝ առանց պարզ պարագաների, որոնց փոխարեն մեր մոդելներն են, և այդ մոդելների տեղերը։ */
export function furnish(model: ChurchModel): { model: ChurchModel; places: VesselPlace[] } {
  const places = model.items.flatMap((item, index): VesselPlace[] => {
    const known = VESSELS[item.type];
    return known ? [{ ...known, spot: `vessel:${known.vessel}:${index}`, at: [item.at[0], item.y ?? 0, item.at[1]], rot: item.rot ?? 0, item }] : [];
  });
  if (model.items.some((item) => item.type === "font")) places.push({ ...DOVE, spot: `vessel:${DOVE.vessel}:0` });
  return { model: { ...model, items: model.items.filter((item) => !VESSELS[item.type]) }, places };
}

/** Առարկաների կետերը՝ իրենց վերևում։ Երևում են միայն մոտենալիս, որ ընդհանուր տեսքը չծանրաբեռնվի։ */
export function vesselSpots(model: ChurchModel, places: VesselPlace[], nameOf: (vessel: string) => string | undefined): Hotspot[] {
  const all = computeHotspots(model), font = all.find((spot) => spot.kind === "avazan");
  return places.flatMap((place): Hotspot[] => {
    const name = nameOf(place.vessel), base = all.find((spot) => spot.item && spot.item === place.item) ?? font;
    if (!name || !base) return [];
    const [x, y, z] = place.at, top = place.vessel === "kshots" ? 2.5 : place.vessel === "burvar" ? 1.75 : place.height;
    return [{ ...base, id: place.spot, name, at: [x, y + top + 0.12, z], item: place.item, near: 12 }];
  });
}

// Ինչ է անում այս ֆայլը. որոշում է՝ որ սպասքը որտեղ է կանգնում ներսի մոդելում. կանչում են inside-stage.tsx-ը և vessels.ts-ը։
