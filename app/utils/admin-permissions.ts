/** What an admin other than the owner may be allowed to do; the owner may do all of it. */
export const ADMIN_PERMISSIONS = {
  places: "Սրբավայրեր՝ խմբագրել, ցուցադրել/թաքցնել, ընթերցողների առաջարկներ",
  "places-delete": "Սրբավայրեր՝ ջնջել և փոխել սև ցուցակը",
  people: "Օգտատերերի ցանկը և Excel-ը",
  psalms: "Ձայնագրության տողերի ժամանակները նշել (սաղմոսներ, աղոթքներ)",
  layout: "Աղոթքների ձևավորում՝ դիրք, թռչնատառ, գույներ, տեքստի ուղղում",
  glossary: "Բառարան՝ ավելացնել և խմբագրել բառերը",
  help: "Օգնության տեսանյութեր՝ վերբեռնել և փոխել",
  guides: "Կարգեր և վարքեր՝ ուղեցույցներ, հարց ու պատասխան, տոնացույց, Պատարագամատույց, շարականներ",
  workshop: "Եկեղեցիների արհեստանոց՝ հավաքել 3D մոդելներ",
  copy: "Մշակողի ռեժիմ (տեքստերի պատճենում)",
} as const;
export type AdminPermission = keyof typeof ADMIN_PERMISSIONS;
export const isAdminPermission = (value: unknown): value is AdminPermission => typeof value === "string" && value in ADMIN_PERMISSIONS;

export function parsePermissions(json: string | null | undefined): AdminPermission[] {
  try { const value = JSON.parse(json ?? "[]"); return Array.isArray(value) ? value.filter(isAdminPermission) : []; } catch { return []; }
}

// Ինչ է անում այս ֆայլը. ադմինի իրավունքների ցանկը և կարդալը. կանչում են ադմինի էջերը և app/auth/admin/require.server.ts-ը։
