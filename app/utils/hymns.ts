// Շարականներ (`hymns`, migration 0063)։
import type { GuideStatus } from "./guides";

/** Ժամերը՝ Ժամերգությունների ուղեցույցի բլոկների id-ներով (/church/hours#night)։ */
export const HOURS = {
  night: "Գիշերային ժամ",
  morning: "Առավոտյան ժամ",
  sunrise: "Արևագալի ժամ",
  "third-hour": "Երրորդ ժամ",
  "sixth-hour": "Վեցերորդ ժամ",
  "ninth-hour": "Իններորդ ժամ",
  evening: "Երեկոյան ժամ",
  peace: "Խաղաղական ժամ",
  rest: "Հանգստյան ժամ",
  patarag: "Սուրբ Պատարագ",
} as const;
export type Hour = keyof typeof HOURS;
export const isHour = (value: unknown): value is Hour => typeof value === "string" && value in HOURS;

/** Ութ ձայնեղանակները։ ⚑ Ճշտել անվանումները։ */
export const MODES = ["Ա ձայն", "Ա կողմ", "Բ ձայն", "Բ կողմ", "Գ ձայն", "Գ կողմ", "Դ ձայն", "Դ կողմ"];

export type Hymn = {
  id: number; title: string; feast: string; hour: Hour | ""; mode: string; performer: string;
  grabar: string; ashkharhabar: string; note: string; status: GuideStatus; sort: number;
};

