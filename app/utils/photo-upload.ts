import { toWebp } from "./image-webp";

/** Մեկ նկարի վիճակը վերբեռնման ժամանակ (սալիկը ցույց է տալիս սա)։ */
export type UploadTile = {
  id: string;
  name: string;
  /** Նախադիտումը (blob: հասցե), երբ նկարը արդեն պատրաստ է։ */
  preview?: string;
  status: "preparing" | "waiting" | "uploading" | "done" | "error";
  /** 0–1, միայն «uploading»-ի ժամանակ։ */
  progress: number;
  error?: string;
  /** Պահված ֆայլի բանալին (սերվերի պատասխանից)։ */
  key?: string;
  blob?: Blob;
  /** Բրաուզերը չի կարող ցույց տալ (HEIC). սալիկում պատկերակ է։ */
  noPreview?: boolean;
};

/** Ադմինի նկարի առավելագույնը (սերվերը նույնն է ստուգում)։ */
export const PLACE_PHOTO_MAX_BYTES = 15_000_000;

const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp"]);

function isHeicFile(file: File) {
  return /^image\/hei[cf]/u.test(file.type) || /\.hei[cf]$/iu.test(file.name);
}

/** Ֆայլի վերջավորությունը մեծատառերով (AVIF, HEIC…), որ սխալի տեքստը հասկանալի լինի։ */
function extension(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toUpperCase().slice(0, 6) : "";
}

/**
 * Նկարը պատրաստում է ուղարկելու. դառնում է թեթև WebP։ Եթե բրաուզերը չի կարողանում բացել այն
 * (օր.՝ AVIF կամ HEIC հին բրաուզերում), վերադարձնում է հասկանալի սխալ, ոչ թե լուռ բաց թողնում։
 */
export async function preparePhoto(file: File, maxBytes: number): Promise<{ blob: Blob; noPreview?: boolean } | { error: string }> {
  const blob = await toWebp(file).catch(() => file);
  // Android-ի Chrome-ը HEIC չի բացում. ուղարկում ենք ինչպես կա, սերվերը դարձնում է WebP (Cloudflare Images)։
  if (!ACCEPTED.has(blob.type) && isHeicFile(file)) {
    if (file.size > maxBytes) return { error: `Շատ մեծ է (մինչև ${Math.round(maxBytes / 1_000_000)} ՄԲ)։` };
    return { blob: file, noPreview: true };
  }
  if (!ACCEPTED.has(blob.type)) {
    const ext = extension(file.name);
    return { error: `${ext ? `${ext} ձևաչափը` : "Այս ֆայլը"} չի բացվում։ Պահեք JPG կամ PNG։` };
  }
  if (blob.size > maxBytes) return { error: `Շատ մեծ է (մինչև ${Math.round(maxBytes / 1_000_000)} ՄԲ)։` };
  return { blob };
}

/** Ուղարկում է մեկ նկար (ֆայլը հենց հարցման մարմինն է) և հաղորդում առաջընթացը։ */
export function sendPhoto(url: string, blob: Blob, onProgress: (share: number) => void) {
  return new Promise<{ key: string } | { error: string }>((resolve) => {
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.setRequestHeader("content-type", blob.type);
    request.upload.onprogress = (event) => { if (event.lengthComputable) onProgress(event.loaded / event.total); };
    request.onload = () => {
      let answer: { key?: string; error?: string } = {};
      try { answer = JSON.parse(request.responseText) as typeof answer; } catch { /* սերվերի տեքստ չէ */ }
      if (request.status >= 200 && request.status < 300 && answer.key) resolve({ key: answer.key });
      else resolve({ error: answer.error ?? (request.status === 429 ? "Շատ նկարներ միանգամից։ Մի րոպե սպասեք և փորձեք նորից։" : "Չհաջողվեց վերբեռնել։ Փորձեք նորից։") });
    };
    request.onerror = () => resolve({ error: "Կապը ընդհատվեց։ Փորձեք նորից։" });
    request.send(blob);
  });
}

/** Նոր սալիկներ ընտրված ֆայլերի համար (skeleton-ով, մինչև նկարը պատրաստ լինի)։ */
export function newTiles(files: File[]): UploadTile[] {
  return files.map((file) => ({ id: crypto.randomUUID(), name: file.name, status: "waiting", progress: 0 }));
}
