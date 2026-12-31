/** Նկարի երկար կողմի առավելագույնը (px). բավական է էկրանի և ամբողջ էկրանով դիտելու համար։ */
export const PHOTO_SIDE = 1920;

/** Քարտեզի գծանկարի երկար կողմը (px). կայքում ամենամեծը 320 px է (քարտեզի քարտը), նշանը՝ 60 px։ */
const DRAWING_SIDE = 384;

/** Ընտրված գծանկարի առավելագույնը, մինչև փոքրացնելը։ */
export const DRAWING_SOURCE_MAX_BYTES = 20_000_000;

/** Փոքրացրած գծանկարի առավելագույնը. սերվերը սրանից մեծը չի պահում։ */
export const DRAWING_STORED_MAX_BYTES = 1_000_000;

/** Նկարը canvas-ի վրա, երկար կողմը՝ ոչ ավել, քան `side` (թափանցիկ ֆոնը մնում է)։ */
async function drawScaled(file: Blob, side: number) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (context) {
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  }
  bitmap.close();
  return canvas;
}

const encode = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * Քարտեզի գծանկարը՝ փոքր WebP (մի քանի տասնյակ ԿԲ), թափանցիկ ֆոնով։ Safari-ն WebP չի գրում, այնտեղ
 * մնում է PNG (ոչ JPEG, որ ֆոնը չսպիտակի)։ Եթե նկարը չի բացվում՝ null։
 */
export async function toMapDrawing(file: Blob): Promise<Blob | null> {
  try {
    return await encode(await drawScaled(file, DRAWING_SIDE), "image/webp", 0.8);
  } catch {
    return null;
  }
}

/**
 * Բրաուզերում նկարը դարձնում է թեթև WebP (առավելագույնը 1920 px, որակը 0.82)։ Ցանկացած ձևաչափ,
 * որ բրաուզերը կարող է բացել (JPEG, PNG, HEIC iPhone-ում, GIF, BMP…), դառնում է WebP։ Եթե բրաուզերը
 * WebP չի կարող գրել (հին Safari), JPEG է։ Եթե բացել չի կարող, վերադարձնում է բնօրինակը։
 */
export async function toWebp(file: Blob): Promise<Blob> {
  if (!file.type.startsWith("image/") && file.type !== "") return file;
  try {
    const canvas = await drawScaled(file, PHOTO_SIDE);
    const webp = await encode(canvas, "image/webp", 0.82);
    const blob = webp?.type === "image/webp" ? webp : await encode(canvas, "image/jpeg", 0.85);
    if (!blob) return file;
    // Արդեն թեթև WebP-ն թողնում ենք ինչպես կա։
    return file.type === "image/webp" && blob.size >= file.size ? file : blob;
  } catch {
    return file;
  }
}

/** Ֆայլի անունը ըստ իր տեսակի (photo.webp / photo.jpg)։ */
export function photoName(blob: Blob) {
  return blob.type === "image/webp" ? "photo.webp" : blob.type === "image/png" ? "photo.png" : "photo.jpg";
}

/**
 * Տեղի հին (JPEG/PNG) նկարները մեկ առ մեկ դարձնում է WebP. բրաուզերը ներբեռնում է, փոխարկում և ետ
 * ուղարկում ադմինի էջին (intent=replace-photo)։ Worker-ը միայն պահում է. Worker-ում փոխարկելը
 * անվճար պլանի CPU սահմանից դուրս է։ Վերադարձնում է չհաջողվածների թիվը։
 */
export async function convertPlacePhotos(placeId: string, keys: string[], mediaUrl: (key: string) => string, onStep: (index: number) => void) {
  let failed = 0;
  for (const [index, key] of keys.entries()) {
    onStep(index);
    try {
      const original = await fetch(mediaUrl(key), { cache: "no-store" }).then((response) => response.ok ? response.blob() : Promise.reject(new Error("fetch")));
      const blob = await toWebp(original);
      if (blob === original) { failed++; continue; }
      const form = new FormData();
      form.set("intent", "replace-photo");
      form.set("key", key);
      form.set("photo", blob, photoName(blob));
      const response = await fetch(`/admin/places/${encodeURIComponent(placeId)}`, { method: "POST", body: form });
      if (!response.ok) failed++;
    } catch {
      failed++;
    }
  }
  return failed;
}

/** Արդեն WebP չդարձած նկարները։ */
export const oldPhotos = (photos: string[]) => photos.filter((key) => !key.endsWith(".webp"));

// Ինչ է անում այս ֆայլը. բրաուզերում նկարները փոքրացնում է վերբեռնելուց առաջ (լուսանկար՝ WebP 1920 px, քարտեզի գծանկար՝ 384 px)։
// Կանչում են admin-place.tsx-ը, admin-places.tsx-ը, places/place-drawing.tsx-ը և photo-upload.ts-ը։
