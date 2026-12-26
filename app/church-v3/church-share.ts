// Եկեղեցու հղումը «Եկեղեցու կառուցվածքը» էջում։ Եկեղեցիներն ու քարտերը 3D-ի ճյուղում են (feat/church-3d). առանց դրա՝ ոչինչ չի փոխվում։
import { cutAtWord } from "../utils/seo";
import { churchKinds } from "./church-kinds";

type Share = {
  churchLink: (id: string) => string;
  sharedChurch: (search: string) => string | undefined;
  churchCard: (search: string, origin: string) => { name: string; title: string; path: string; image: string } | null;
};
const share = Object.values(import.meta.glob<Share>("../church3d/share.ts", { eager: true }))[0];

/** Ուղարկելու հղումը՝ հենց այս պահի քարտով (ցերեկ կամ գիշեր)։ */
export const churchLink = (id: string) => share?.churchLink(id) ?? "/church/structure";
/** Որ եկեղեցին է նշված հասցեում (?church=gayane)։ */
export const sharedChurch = (search: string) => share?.sharedChurch(search);

/** Հղման քարտը. նկարագրությունը էջի «Տեսակները» տեքստից է՝ տեսակը և առաջին նախադասությունները։ */
export function churchCard(path: string, search: string, origin: string, blocks: readonly { id: string; text: string }[] = []) {
  const card = path === "/church/structure" ? share?.churchCard(search, origin) : null;
  if (!card) return null;
  const about = churchKinds(blocks.find((block) => block.id === "types")?.text ?? "").kinds.find((item) => item.church.includes(card.name));
  return { ...card, description: cutAtWord(about ? [`${about.kind}։`, about.facts[0]?.text].filter(Boolean).join(" ") : `${card.title}՝ 3D մոդել։`) };
}

/** Ընտրված եկեղեցին՝ հասցեում, առանց էջը վերաբեռնելու։ */
export function rememberChurch(id: string) {
  const url = new URL(window.location.href);
  url.search = `?church=${id}`;
  url.hash = "";
  window.history.replaceState(window.history.state, "", url);
}

// Ինչ է անում այս ֆայլը. եկեղեցու հղումը, քարտը և հասցեն. կանչում են structure.tsx-ը և routes/church-v3.tsx-ը։
