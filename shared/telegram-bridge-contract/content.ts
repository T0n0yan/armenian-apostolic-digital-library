/** Telegram-ից եկող բաժնի, ֆայլերի, ձևավորված տեքստի, հարցման և վայրի տիպերը։ */

import type { CategorySort } from "./categories";

export type BridgeCategory = {
  id: string;
  slug: string;
  name: string;
  defaultSort: CategorySort;
  materialCount: number | null;
  messageCount: number | null;
  chatId: string | null;
  topicId: number | null;
  status: "open" | "closed" | "hidden";
  iconColor: number | null;
  iconEmojiId: string | null;
  isGeneral: boolean;
};

export type BridgeMediaKind = "photo" | "video" | "audio" | "voice" | "animation" | "document";

export type BridgeMedia = {
  /** Stable Telegram file identity; never an access hash or credential. */
  sourceFileId?: string | null;
  index: number;
  kind: BridgeMediaKind;
  mimeType: string | null;
  fileName: string | null;
  sizeBytes: number | null;
  width: number | null;
  height: number | null;
  duration: number | null;
  title: string | null;
  performer: string | null;
  waveform: string | null;
  hasThumbnail: boolean;
  altText: string;
  /** Changes whenever the stored file changes (e.g. a recording replaced in Telegram); used in URLs. */
  version?: string | null;
  /** The file's R2 key (and its thumbnail's), for serving straight from the bucket's address. */
  objectKey?: string | null;
  thumbnailObjectKey?: string | null;
};

export type BridgeTextEntity = {
  type: "bold" | "italic" | "underline" | "strikethrough" | "spoiler" | "code" | "pre" | "blockquote" | "expandable-blockquote" | "link" | "mention" | "hashtag" | "cashtag" | "bot-command" | "custom-emoji";
  offset: number;
  length: number;
  url: string | null;
  language?: string | null;
  customEmojiId?: string | null;
};

export type BridgeFormattedText = {
  text: string;
  entities: BridgeTextEntity[];
};

export type BridgeRichInline =
  | { type: "text"; text: string }
  | { type: "bold" | "italic" | "underline" | "strikethrough" | "spoiler" | "code" | "subscript" | "superscript" | "mark"; children: BridgeRichInline[] }
  | { type: "link"; url: string | null; children: BridgeRichInline[] }
  | { type: "custom-emoji"; alt: string; documentId: string | null }
  | { type: "line-break" }
  | { type: "unsupported"; telegramType: string };

export type BridgeRichBlock =
  | { type: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; content: BridgeRichInline[] }
  | { type: "paragraph"; content: BridgeRichInline[] }
  | { type: "pre"; language: string | null; content: BridgeRichInline[] }
  | { type: "list"; ordered: boolean; start: number | null; items: BridgeRichBlock[][] }
  | { type: "blockquote"; expandable: boolean; blocks: BridgeRichBlock[]; caption: BridgeRichInline[] }
  | { type: "divider" }
  | { type: "media"; mediaIndex: number; caption: BridgeRichInline[] }
  | { type: "unsupported"; telegramType: string };

export type BridgeRichContent = {
  blocks: BridgeRichBlock[];
  partial: boolean;
};

export type BridgePoll = {
  question: BridgeFormattedText;
  options: Array<{
    text: BridgeFormattedText;
    voterCount: number;
    /** A quiz's right answer, when Telegram tells the syncing account. */
    correct?: boolean;
  }>;
  totalVoters: number;
  closed: boolean;
  anonymous: boolean;
  multipleChoice: boolean;
  quiz: boolean;
  /** A quiz's explanation, shown after answering. */
  solution?: string | null;
};

export type BridgeLocation = {
  latitude: number;
  longitude: number;
  title: string | null;
  address: string | null;
  provider: string | null;
  venueId: string | null;
  venueType: string | null;
  live: boolean;
  livePeriodSeconds: number | null;
  heading: number | null;
  proximityNotificationRadius: number | null;
  expiresAt: string | null;
};

export type BridgeContentType =
  | "text"
  | "photo"
  | "album"
  | "video"
  | "voice"
  | "audio"
  | "poll"
  | "location"
  | "document"
  | "animation"
  | "unsupported";

// Ինչ է անում այս ֆայլը. նկարագրում է Telegram-ի գրառման մասերի տիպերը (տեքստ, ֆայլ, հարցում, վայր)։
// Կանչվում է `shared/telegram-bridge-contract.ts` մուտքի միջոցով (կայք, համաժամեցում)։
