/** Telegram-ի հաղորդագրության/թեմայի id-ներից կայքի id-ներ և slug-եր ստեղծելը և հետ կարդալը։ */

export function telegramReferenceKey(chatId: string, messageId: number) {
  return `${chatId}:${messageId}`;
}

export function telegramTopicKey(chatId: string, topicId: number) {
  return `${chatId}:${topicId}`;
}

export function createMaterialId(chatId: string, messageId: number) {
  const chatPart = chatId.startsWith("-") ? `n${chatId.slice(1)}` : `p${chatId}`;
  return `material_tg_${chatPart}_${messageId}`;
}

function telegramChatSlugPart(chatId: string) {
  return chatId.startsWith("-") ? `n${chatId.slice(1)}` : `p${chatId}`;
}

export function createTopicCategoryId(chatId: string, topicId: number) {
  return `telegram_topic:${chatId}:${topicId}`;
}

export function createTopicSlug(chatId: string, topicId: number) {
  return `topic-${telegramChatSlugPart(chatId)}-${topicId}`;
}

export function parseTopicSlug(slug: string) {
  const match = /^topic-([np])(\d{1,20})-(\d{1,10})$/u.exec(slug);
  if (!match) return null;
  const topicId = Number(match[3]);
  if (!Number.isSafeInteger(topicId) || topicId <= 0) return null;
  return { chatId: `${match[1] === "n" ? "-" : ""}${match[2]}`, topicId };
}

export function parseMaterialId(id: string) {
  const match = /^material_tg_([np])(\d{1,20})_(\d{1,20})$/u.exec(id);
  if (!match) return null;
  const messageId = Number(match[3]);
  if (!Number.isSafeInteger(messageId) || messageId <= 0) return null;
  return { chatId: `${match[1] === "n" ? "-" : ""}${match[2]}`, messageId };
}

// Ինչ է անում այս ֆայլը. ստեղծում և կարդում է նյութի id-ն (`material_tg_…`), թեմայի id-ն և slug-ը (`topic-…`)։
// Կանչվում է `shared/telegram-bridge-contract.ts` մուտքի միջոցով (կայք, համաժամեցում, թեստեր)։
