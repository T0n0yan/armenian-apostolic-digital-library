import type { BridgeFormattedText, BridgeRichBlock, BridgeRichContent, BridgeRichInline } from "../../../shared/telegram-bridge-contract";
import { leadingTitleLength, richContentStartsWithTitle, skipPsalmLabel } from "../material-title";
import { type CharStyle, type LayoutParagraph, type PrayerLayout, newParagraph } from "./model";
import { compressStyles } from "./styles";

// ---------- Telegram-ի տեքստից սկզբնական ձևավորում ----------

type SourceMaterial = {
  title: string;
  formattedText: BridgeFormattedText;
  formattedCaption: BridgeFormattedText;
  richContent: BridgeRichContent | null;
};

type Styled = { text: string; styles: CharStyle[] };

function styledFromInline(nodes: BridgeRichInline[], inherited: CharStyle, out: Styled) {
  for (const node of nodes) {
    if (node.type === "text") { out.text += node.text; for (let index = 0; index < node.text.length; index += 1) out.styles.push({ ...inherited }); }
    else if (node.type === "line-break") { out.text += "\n"; out.styles.push({}); }
    else if (node.type === "custom-emoji") { out.text += node.alt; for (let index = 0; index < node.alt.length; index += 1) out.styles.push({ ...inherited }); }
    else if (node.type === "unsupported") continue;
    else {
      const style = node.type === "bold" ? { ...inherited, b: true as const } : node.type === "italic" ? { ...inherited, i: true as const } : inherited;
      styledFromInline(node.children, style, out);
    }
  }
}

function styledFromBlocks(blocks: BridgeRichBlock[], out: Styled[]) {
  for (const block of blocks) {
    if (block.type === "heading" || block.type === "paragraph" || block.type === "pre") {
      const item: Styled = { text: "", styles: [] };
      styledFromInline(block.content, block.type === "heading" ? { b: true } : {}, item);
      out.push(item);
    } else if (block.type === "blockquote") styledFromBlocks(block.blocks, out);
    else if (block.type === "list") for (const entry of block.items) styledFromBlocks(entry, out);
    else if (block.type === "media" && block.caption.length) { const item: Styled = { text: "", styles: [] }; styledFromInline(block.caption, {}, item); out.push(item); }
  }
}

function styledFromFormatted(value: BridgeFormattedText, from: number): Styled {
  const styles: CharStyle[] = Array.from({ length: value.text.length }, () => ({}));
  for (const entity of value.entities) {
    if (entity.type !== "bold" && entity.type !== "italic") continue;
    for (let index = Math.max(0, entity.offset); index < Math.min(value.text.length, entity.offset + entity.length); index += 1) {
      styles[index] = entity.type === "bold" ? { ...styles[index], b: true } : { ...styles[index], i: true };
    }
  }
  return { text: value.text.slice(from), styles: styles.slice(from) };
}

/** Կտորը՝ դատարկ տողերով բաժանված պարբերությունների (եզրերի բացատները հանված)։ */
function toParagraphs(source: Styled): LayoutParagraph[] {
  const result: LayoutParagraph[] = [];
  const pattern = /\n[ \t]*\n\s*/gu;
  let last = 0;
  const push = (from: number, to: number) => {
    while (from < to && /\s/u.test(source.text[from])) from += 1;
    while (to > from && /\s/u.test(source.text[to - 1])) to -= 1;
    if (to <= from) return;
    result.push(newParagraph(source.text.slice(from, to), { spans: compressStyles(source.styles.slice(from, to)) }));
  };
  for (const match of source.text.matchAll(pattern)) { push(last, match.index ?? 0); last = (match.index ?? 0) + match[0].length; }
  push(last, source.text.length);
  return result;
}

/** Էջում այժմ ցույց տրվող տեքստը՝ պարբերություններով (խմբագրի սկզբնական վիճակը)։ */
export function sourceParagraphs(material: SourceMaterial): LayoutParagraph[] {
  let parts: Styled[];
  if (material.richContent) {
    const blocks = richContentStartsWithTitle(material.richContent, material.title) ? material.richContent.blocks.slice(1) : material.richContent.blocks;
    parts = [];
    styledFromBlocks(blocks, parts);
  } else if (material.formattedText.text) {
    const from = skipPsalmLabel(material.formattedText.text, leadingTitleLength(material.formattedText.text, material.title));
    parts = [styledFromFormatted(material.formattedText, from)];
  } else {
    parts = [styledFromFormatted(material.formattedCaption, leadingTitleLength(material.formattedCaption.text, material.title))];
  }
  return parts.flatMap(toParagraphs);
}

/** Նոր խմբագրի սկիզբը. թռչնատառը՝ առաջին պարբերությանը, ինչպես մինչ այժմ։ */
export function seedLayout(material: SourceMaterial): PrayerLayout {
  const paragraphs = sourceParagraphs(material);
  if (paragraphs[0]) paragraphs[0] = { ...paragraphs[0], initial: true };
  return { v: 2, paragraphs: paragraphs.length ? paragraphs : [newParagraph("", { initial: true })] };
}

/** Բուն աղոթքի պարբերությունները (առանց նկարագրության ու պիտակների)՝ առանձին կիսվելու համար։ */
export function prayerParagraphs(layout: PrayerLayout) {
  return layout.paragraphs.filter((paragraph) => paragraph.prayer && paragraph.text.trim());
}

/** Telegram-ի տեքստի նշանը (FNV-1a). փոխվելու դեպքում ադմինը զգուշացում է տեսնում։ */
export function sourceHash(material: SourceMaterial) {
  const text = sourceParagraphs(material).map((paragraph) => paragraph.text).join("\n\n");
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${text.length.toString(36)}-${hash.toString(36)}`;
}

// Ինչ է անում այս ֆայլը. Telegram-ի տեքստից աղոթքի սկզբնական ձևավորում և տեքստի նշանը (փոխվելու զգուշացման համար)։
// Կանչում է app/utils/prayer-layout.ts-ը։
