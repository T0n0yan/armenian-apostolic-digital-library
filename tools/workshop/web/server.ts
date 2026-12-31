// Կապը Mac-ի ծրագրի հետ (server/api.mjs)։
import type { Job, Media, Project, Space } from "./types";

export class Problem extends Error { constructor(readonly status: number, text: string) { super(text); } }
const HEAD = { "x-workshop": "1" };
async function ask<T>(path: string, init: RequestInit = {}): Promise<T> {
  let answer: Response;
  try { answer = await fetch(`/api/${path}`, { ...init, headers: { ...HEAD, ...init.headers } }); } catch { throw new Problem(0, "Mac-ի հետ կապ չկա։ Ստուգիր՝ արհեստանոցը բա՞ց է Mac-ում։"); }
  const data = await answer.json().catch(() => ({}));
  if (!answer.ok) throw new Problem(answer.status, data.error ?? "Չստացվեց։ Փորձիր նորից։");
  return data as T;
}
const post = <T>(path: string, body: unknown = {}, method = "POST") => ask<T>(path, { method, body: JSON.stringify(body) });

export type Card = { id: string; name: string; changed: number; parts: number; cover: boolean };
export const server = {
  me: () => ask<{ local: boolean }>("me"),
  list: () => ask<Card[]>("churches"),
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
  image: (id: string, file: File) => ask<{ file: string; ratio: number }>(`churches/${id}/image?name=${encodeURIComponent(file.name)}`, { method: "POST", body: file }),
  cover: (id: string, image: Blob) => ask(`churches/${id}/cover`, { method: "POST", body: image }),
  model: (id: string, space: Space, data: ArrayBuffer) => ask<{ file: string; size: number }>(`churches/${id}/export?space=${space}`, { method: "POST", body: data }),
  show: (id: string, space: Space) => post(`churches/${id}/show?space=${space}`),
  phone: () => post<{ link?: string; qr?: string; error?: string }>("phone"),
  file: (id: string, path: string) => `/api/churches/${id}/file/${path}`,
  /** Մեծ ֆայլ՝ տոկոսով (fetch-ը ուղարկելու ընթացքը չի ասում)։ */
  upload: (id: string, space: Space, file: File, onPart: (part: number) => void) => new Promise<void>((done, fail) => {
    const call = new XMLHttpRequest();
    call.open("POST", `/api/churches/${id}/media?space=${space}&name=${encodeURIComponent(file.name)}`);
    call.setRequestHeader("x-workshop", "1");
    call.upload.onprogress = (event) => { if (event.lengthComputable) onPart(event.loaded / event.total); };
    call.onload = () => { if (call.status < 300) return done(); let text = "Ֆայլը չհասավ"; try { text = JSON.parse(call.responseText).error; } catch { /* մնում է ընդհանուր տեքստը */ } fail(new Problem(call.status, text)); };
    call.onerror = () => fail(new Problem(0, "Կապն ընդհատվեց։ Փորձիր նորից։"));
    call.send(file);
  }),
};

// Ինչ է անում այս ֆայլը. ուղարկում և բերում է տվյալները Mac-ից. կանչում են store.ts-ը և էկրանները։
