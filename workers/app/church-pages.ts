/** «Կարգեր և վարքեր»-ի ընդհանուր JSON-ները (թեմայի տեքստը, որոնման ինդեքսը). անձնական ոչինչ չունեն։ */
export const CHURCH_JSON = ["/api/church-v3-topic", "/api/church-index"];
/** Բաժնի բոլոր էջերի route-ը. loader-ը ընթերցողին չի կարդում, ուստի բոլորը ստանում են նույն պատրաստ էջը։ */
export const CHURCH_ROUTE = "routes/church-v3";

/** Բաժնի հրապարակված էջերը. սևագրերը (/church/preview) և հին հասցեները չեն պահվում։ */
export function isChurchPage(page: string) {
  return CHURCH_JSON.includes(page) || page === "/church" || (page.startsWith("/church/") && !/^\/church\/(preview|v3)(\/|$)/u.test(page));
}

/** Ադմինի գրառումը, որից հետո բաժնի էջերը պետք է նորից պատրաստվեն։ */
export function changesChurch(request: Request) {
  return request.method !== "GET" && request.method !== "HEAD" && /^\/admin\/(guides|texts|calendar|questions|hymns|church-audio)(\/|\.data|$)/u.test(new URL(request.url).pathname);
}

// Ինչ է անում այս ֆայլը. ասում է Cloudflare-ի պահոցին՝ «Կարգեր և վարքեր»-ի որ էջերը պահել և ո՞ր փոփոխությունից հետո թարմացնել։
// Կանչում են workers/app/handle.ts-ը և edge-cache.ts-ը։
