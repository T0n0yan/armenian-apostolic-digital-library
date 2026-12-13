/** Մեկ Telegram գրառման (նյութի) ամբողջական տիպը և էջավորումը։ */

import type { ContentCategoryId } from "./categories";
import type { BridgeContentType, BridgeFormattedText, BridgeLocation, BridgeMedia, BridgePoll, BridgeRichContent } from "./content";
import type { BridgeSearchMatch } from "./search";

export type BridgePost = {
  id: string;
  chatId: string;
  messageId: number;
  constituentMessageIds: number[];
  topicId: number | null;
  forumTopicId: number | null;
  mediaGroupId: string | null;
  title: string;
  telegramUrl: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  contentText: string;
  captionText: string;
  formattedText: BridgeFormattedText;
  formattedCaption: BridgeFormattedText;
  richContent: BridgeRichContent | null;
  contentType: BridgeContentType;
  poll: BridgePoll | null;
  location: BridgeLocation | null;
  unsupportedType: string | null;
  tags: string[];
  publishedAt: string | null;
  editedAt: string | null;
  dateValue: string | null;
  numberValue: number | null;
  media: BridgeMedia[];
  deleted: boolean;
  /** Telegram user ID of the sender; the chat's own ID for anonymous admins; null if unknown. */
  authorId?: string | null;
  authorName?: string | null;
  searchMatch?: BridgeSearchMatch;
};

export type BridgePostPage = {
  posts: BridgePost[];
  nextCursor: string | null;
  total: number | null;
};

export type BridgeCategoryMappings = {
  topics: Record<string, ContentCategoryId>;
  hashtags: Record<string, ContentCategoryId>;
  posts: Record<string, ContentCategoryId>;
};

// Ինչ է անում այս ֆայլը. նկարագրում է համաժամեցումից եկող գրառումը (BridgePost), գրառումների էջը և բաժինների կապերը։
// Կանչվում է `shared/telegram-bridge-contract.ts` մուտքի միջոցով (կայք, համաժամեցում)։
