import type { BridgePost, BridgeRichBlock, BridgeRichInline } from "../telegram-bridge-contract";
import { primaryKinds, type SearchableTelegramDocument, type SearchableTelegramFieldKind } from "./common";

function addField(fields: SearchableTelegramDocument["fields"], kind: SearchableTelegramFieldKind, value: string | null | undefined, primary = primaryKinds.has(kind), blockId: string | null = null) {
  const clean = value?.trim();
  if (clean) fields.push({ kind, value: Array.from(clean).slice(0, 8_000).join(""), primary, blockId });
}

function inlineText(nodes: BridgeRichInline[]): string {
  return nodes.map((node) => {
    if (node.type === "text") return node.text;
    if (node.type === "line-break") return "\n";
    if (node.type === "custom-emoji") return node.alt;
    if (node.type === "unsupported") return "";
    return inlineText(node.children);
  }).join("");
}

function addRichBlockFields(fields: SearchableTelegramDocument["fields"], blocks: BridgeRichBlock[], prefix = "block") {
  blocks.forEach((block, index) => {
    const blockId = `${prefix}-${index}`;
    if (block.type === "heading" || block.type === "paragraph" || block.type === "pre") {
      addField(fields, block.type === "heading" ? "title" : "body", inlineText(block.content), block.type === "heading", blockId);
    } else if (block.type === "blockquote") {
      addField(fields, "caption", inlineText(block.caption), false, `${blockId}-caption`);
      addRichBlockFields(fields, block.blocks, blockId);
    } else if (block.type === "list") {
      block.items.forEach((item, itemIndex) => addRichBlockFields(fields, item, `${blockId}-${itemIndex}`));
    } else if (block.type === "media") {
      addField(fields, "caption", inlineText(block.caption), false, `${blockId}-caption`);
    }
  });
}

export function createSearchableTelegramDocument(post: BridgePost, topicTitle = post.categoryName ?? ""): SearchableTelegramDocument {
  const fields: SearchableTelegramDocument["fields"] = [];
  addField(fields, "title", post.title);
  if (post.richContent) addRichBlockFields(fields, post.richContent.blocks);
  else {
    addField(fields, "body", post.contentText, false, "formatted-text");
    addField(fields, "caption", post.captionText, false, "formatted-caption");
  }
  addField(fields, "poll-question", post.poll?.question.text, true, "poll-question");
  for (const [index, option] of (post.poll?.options ?? []).entries()) addField(fields, "poll-option", option.text.text, false, `poll-option-${index}`);
  addField(fields, "location", post.location?.title);
  addField(fields, "location", post.location?.address, false);
  for (const media of post.media) {
    addField(fields, "audio", media.title);
    addField(fields, "audio", media.performer, false);
    addField(fields, "document", media.fileName, false);
  }
  addField(fields, "topic", topicTitle, false);
  for (const tag of post.tags) addField(fields, "hashtag", tag, false);
  return {
    chatId: post.chatId, messageId: post.messageId, topicId: post.topicId ?? post.forumTopicId,
    mediaGroupId: post.mediaGroupId,
    constituentMessageIds: post.constituentMessageIds.length ? post.constituentMessageIds : [post.messageId], fields,
  };
}

// Ինչ է անում այս ֆայլը. Telegram-ի գրառումից կազմում է որոնելի դաշտերը (վերնագիր, տեքստ, հարցում, աուդիո, թեմա, hashtag)։
// Կանչում է shared/telegram-search.ts-ը (cloud-sync-ը և որոնման ինդեքսը)։
