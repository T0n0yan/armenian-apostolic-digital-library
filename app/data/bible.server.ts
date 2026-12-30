import { env } from "cloudflare:workers";
import type { Verse } from "../bible/engine/pages-text";
import { type BookText, bookTextUrl } from "../bible/texts";

/** Մեկ գլխի համարները՝ կայքի ստատիկ ֆայլից (բազա չի հարցվում)։ */
export async function loadChapter(request: Request, id: string, chapter: number): Promise<Verse[] | null> {
  const url = bookTextUrl(id);
  if (!url) return null;
  const response = await env.ASSETS.fetch(new URL(url, request.url));
  if (!response.ok) throw new Error(`Աստվածաշունչ ${id}: ${response.status}`);
  return (await response.json() as BookText)[chapter] ?? null;
}

// Ինչ է անում այս ֆայլը. կարդում է գրաբար տեքստը սերվերում (app/assets/bible/grabar-1895/)։ Կանչում է routes/bible.tsx-ը։
