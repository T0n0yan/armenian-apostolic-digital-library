import { ACCESS_PARTS, addServant, setAccessPart } from "./place-answers";
import { insideArmenia, isPlaceKind, parseCoordinates } from "./places";
import { PLACE_CHOICES } from "./support-relay";
import { cleanSettlement, isPlaceRegionCode, splitRegion } from "./place-regions";

/** The site's «Ավելացնել սրբավայր» form: reading and checking what was sent (data/place-web.server.ts saves it). */
export const WEB_PHOTO_LIMIT = 8;
export const PHOTO_BYTES = 8_000_000;
export const PHOTO_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
/** Ընտրելուն պես վերբեռնված նկարների ժամանակավոր տեղը (ուղարկելիս տեղափոխվում են, մնացածը՝ գիշերը ջնջվում)։ */
export const PENDING_PHOTOS = "submissions/pending/";
/** Օգտատիրոջ ժամանակավոր թղթապանակը. id-ից միայն անվտանգ նշանները։ */
export const pendingFolder = (userId: string) => `${PENDING_PHOTOS}${userId.replace(/[^\w-]/gu, "_").slice(0, 80)}/`;
const PENDING_KEY = /^submissions\/pending\/[\w-]{1,80}\/[\w-]{1,64}\.(?:jpg|png|webp)$/u;
// A reader can't flood the list: this many unhandled places at once.
export const OPEN_LIMIT = 5;
const MAX_TEXT = 1500;

export type WebPlaceErrors = Partial<Record<"name" | "location" | "kind" | "photos" | "form", string>>;

const clean = (value: FormDataEntryValue | null, limit = MAX_TEXT) => String(value ?? "").replace(/[\p{Cc}\p{Cf}]/gu, (character) => (character === "\n" ? "\n" : "")).trim().slice(0, limit);

/** Reads and checks the form; the photos come back as files to store once the row exists. */
export function readWebPlace(form: FormData) {
  const errors: WebPlaceErrors = {};
  const name = clean(form.get("name"), 120);
  if (name.length < 3) errors.name = "Գրեք եկեղեցու կամ սրբավայրի անունը։";
  const point = parseCoordinates(clean(form.get("location"), 600));
  if (!point) errors.location = "Նշեք տեղը. սեղմեք «Ես այնտեղ եմ» կամ տեղադրեք Google Maps-ի հղումը կամ կոորդինատները։";
  else if (!insideArmenia(point.latitude, point.longitude)) errors.location = "Այս կետը Հայաստանից դուրս է։ Ստուգեք հղումը։";
  const kind = clean(form.get("kind"), 20);
  if (!isPlaceKind(kind)) errors.kind = "Ընտրեք տեսակը։";
  const active = ["yes", "no", "renovation"].includes(clean(form.get("active"), 12)) ? clean(form.get("active"), 12) : "";
  // People serving: rank + name pairs, written with the rank's address (as in the bot).
  const roles = form.getAll("clergyRole").map((value) => clean(value, 40));
  const names = form.getAll("clergyName").map((value) => clean(value, 160));
  const clergy = roles.reduce((text, role, index) => (names[index] && (PLACE_CHOICES.clergy as readonly string[]).includes(role) ? addServant(text, role, names[index]) : text), "");
  // Միայն պատրաստի տարբերակները. «Մեքենայով հասանելիություն՝ …» և այլն, ամեն մեկը իր տողով։
  const accessibility = ACCESS_PARTS.reduce((text, part) => {
    const picked = clean(form.get(`access-${part.key}`), 300);
    return (part.options as readonly string[]).includes(picked) ? setAccessPart(text, part.key, picked) : text;
  }, "");
  const photos = form.getAll("photos").filter((value): value is File => value instanceof File && value.size > 0);
  // Արդեն վերբեռնված նկարների բանալիները (նոր ձևը). ֆայլերը՝ հին բաց էջերի համար։
  const photoKeys = [...new Set(form.getAll("photoKeys").map((value) => String(value)).filter((key) => PENDING_KEY.test(key)))];
  if (photos.length + photoKeys.length > WEB_PHOTO_LIMIT) errors.photos = `Առավելագույնը ${WEB_PHOTO_LIMIT} նկար։`;
  else if (photos.some((file) => !PHOTO_TYPES[file.type] || file.size > PHOTO_BYTES)) errors.photos = "Նկարները պետք է լինեն JPG, PNG կամ WebP, յուրաքանչյուրը մինչև 8 ՄԲ։";
  const credit = form.get("credit") === "name";
  // Մարզը՝ միայն ցուցակից (dropdown)։ Հին բաց էջերը դեռ կարող են ուղարկել ազատ «region» տեքստ։
  const legacy = splitRegion(clean(form.get("region"), 120));
  const picked = String(form.get("regionCode") ?? "");
  return {
    errors,
    fields: {
      name, point, kind, active,
      regionCode: isPlaceRegionCode(picked) ? picked : legacy.code ?? "",
      settlement: cleanSettlement(clean(form.get("settlement"), 80)) || legacy.settlement.slice(0, 80),
      liturgy: active === "yes" ? clean(form.get("liturgy"), 300) : "",
      services: active === "yes" ? clean(form.get("services"), 500) : "",
      clergy: active === "yes" ? clergy.slice(0, MAX_TEXT) : "",
      openHours: clean(form.get("openHours"), 300),
      accessibility,
      notes: clean(form.get("notes")),
      credit,
      creditName: credit ? clean(form.get("creditName"), 80) : "",
    },
    photos,
    photoKeys,
  };
}

export type WebPlace = ReturnType<typeof readWebPlace>;

