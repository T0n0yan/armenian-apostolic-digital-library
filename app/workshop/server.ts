// Կապը պահոցի հետ՝ Mac-ում tools/workshop/server/api.mjs, կայքում app/routes/admin-workshop-api.ts։
import { toWebp } from "../utils/image-webp";
import type { Job, Media, Project, Space } from "./types";

export class Problem extends Error { constructor(readonly status: number, text: string) { super(text); } }
const HEAD = { "x-workshop": "1" };
let base = "/api";
/** Կայքի էջը սկզբում ասում է իր հասցեն. առանց դրա էջը Mac-ինն է։ */
export function connectSite(address: string) { base = address; server.site = true; }
async function ask<T>(path: string, init: RequestInit = {}): Promise<T> {
  let answer: Response;
  try { answer = await fetch(`${base}/${path}`, { ...init, headers: { ...HEAD, ...init.headers } }); } catch { throw new Problem(0, server.site ? "Կապ չկա։ Ստուգիր ինտերնետը։" : "Mac-ի հետ կապ չկա։ Ստուգիր՝ արհեստանոցը բա՞ց է Mac-ում։"); }
  const data = (await answer.json().catch(() => ({}))) as { error?: string };
  if (!answer.ok) throw new Problem(answer.status, data.error ?? "Չստացվեց։ Փորձիր նորից։");
  return data as T;
}
const post = <T>(path: string, body: unknown = {}, method = "POST") => ask<T>(path, { method, body: JSON.stringify(body) });

/** Մեծ ֆայլ՝ տոկոսով (fetch-ը ուղարկելու ընթացքը չի ասում)։ */
const big = (path: string, file: Blob, onPart: (part: number) => void) => new Promise<unknown>((done, fail) => {
  const call = new XMLHttpRequest();
  call.open("POST", `${base}/${path}`);
  call.setRequestHeader("x-workshop", "1");
  call.upload.onprogress = (event) => { if (event.lengthComputable) onPart(event.loaded / event.total); };
  call.onload = () => { let data: { error?: string } = {}; try { data = JSON.parse(call.responseText); } catch { /* մնում է ընդհանուր տեքստը */ } if (call.status < 300) done(data); else fail(new Problem(call.status, data.error ?? "Ֆայլը չհասավ")); };
  call.onerror = () => fail(new Problem(0, "Կապն ընդհատվեց։ Փորձիր նորից։"));
  call.send(file);
});

export type Card = { id: string; name: string; changed: number; parts: number; cover: boolean };
export const server = {
  site: false,
  me: async () => (server.site ? { local: false } : ask<{ local: boolean }>("me")),
  list: () => ask<Card[]>("churches"),
  /** Կայքում ջնջվածը 30 օր կարելի է վերադարձնել. Mac-ում դրանք թղթապանակում են։ */
  deleted: async () => (server.site ? ask<Card[]>("churches?deleted") : []),
  restore: (id: string) => post(`churches/${id}/restore`),
  create: (name: string, parts: unknown[]) => post<Project>("churches", { name, parts }),
  open: (id: string) => ask<Project>(`churches/${id}`),
  rev: (id: string) => ask<{ rev: number }>(`churches/${id}/rev`),
  save: (project: Project) => post<{ rev: number }>(`churches/${project.id}`, project, "PUT"),
  remove: (id: string) => ask(`churches/${id}`, { method: "DELETE" }),
  media: (id: string) => ask<{ items: Media[] }>(`churches/${id}/media`),
  removeMedia: (id: string, item: Media) => ask(`churches/${id}/media?space=${item.space}&name=${encodeURIComponent(item.name)}`, { method: "DELETE" }),
  job: (id: string) => ask<Job>(`churches/${id}/job`),
  scan: (id: string, space: Space, quality: string) => post<Job>(`churches/${id}/scan`, { space, quality }),
  taken: (id: string, space: Space) => ask(`churches/${id}/ready?space=${space}`, { method: "DELETE" }),
  stop: (id: string) => post(`churches/${id}/stop`),
  image: async (id: string, file: File): Promise<{ file: string; ratio: number }> => {
    if (!server.site) return ask(`churches/${id}/image?name=${encodeURIComponent(file.name)}`, { method: "POST", body: file });
    const small = await toWebp(file), size = await createImageBitmap(small).catch(() => { throw new Problem(400, "Նկարը չբացվեց։ Փորձիր JPG կամ PNG։"); });
    return { ...(await ask<{ file: string }>(`churches/${id}/image`, { method: "POST", body: small })), ratio: size.height / size.width };
  },
  cover: (id: string, image: Blob) => ask(`churches/${id}/cover`, { method: "POST", body: image }),
  model: (id: string, space: Space, data: ArrayBuffer) => ask<{ file: string; size: number }>(`churches/${id}/export?space=${space}`, { method: "POST", body: data }),
  show: (id: string, space: Space) => post(`churches/${id}/show?space=${space}`),
  phone: () => post<{ link?: string; qr?: string; error?: string }>("phone"),
  file: (id: string, path: string) => `${base}/churches/${id}/file/${path}`,
  coverOf: ({ id, changed }: Card) => (server.site ? `${server.file(id, "cover.jpg")}?${changed}` : `/cover/${id}?${changed}`),
  upload: (id: string, space: Space, file: File, onPart: (part: number) => void) => big(`churches/${id}/media?space=${space}&name=${encodeURIComponent(file.name)}`, file, onPart),
  putScan: (id: string, space: Space, file: Blob, onPart: (part: number) => void) => big(`churches/${id}/scan-file?space=${space}`, file, onPart) as Promise<{ file: string }>,
};

// Ինչ է անում այս ֆայլը. ուղարկում և բերում է տվյալները՝ Mac-ից կամ կայքից. կանչում են store.ts-ը և էկրանները։
