export type SearchFilters = {
  query: string;
  categoryId: string;
  scope: "library" | "saved";
  dateFrom: string;
  dateTo: string;
};

export type SearchMaterial = {
  id: string;
  title: string;
  telegramUrl: string;
  categoryName: string;
  categorySlug: string;
  numberValue: number | null;
  dateValue: string | null;
  publishedAt: string | null;
  mediaTypes: string[];
  excerpt: string | null;
  contentType: BridgeContentType;
  preview: MaterialCardPreview;
  personalNote?: string;
  matchReasons?: Array<"telegram" | "personal-note" | BridgeSearchMatchReason>;
  scoreCategory?: BridgeSearchScoreCategory | "personal-note";
  matchedMessageId?: number;
  searchHit?: BridgeSearchHit;
  /** Հեռախոսի որոնումից՝ բացարձակ ուժը և գտնված բառերը վերնագրում (site-find.ts)։ */
  score?: number;
  titleMarks?: Array<[number, number]>;
  /** Ինչ բառ է գտնվել տեքստում. բացված էջում վառվում է հենց դա (rememberFind)։ */
  found?: { path: string; words: string; /** Հարցումը նյութի ամբողջ անունն է («hayr mer»)։ */ named?: boolean };
};

export type SearchMaterialPage = {
  materials: SearchMaterial[];
  total: number;
  highlightQuery: string;
  nextCursor: string | null;
};

import type { BridgeContentType, BridgeSearchHit, BridgeSearchMatchReason, BridgeSearchScoreCategory } from "../../shared/telegram-bridge-contract";
import type { MaterialCardPreview } from "./materials.server";

// Ինչ է անում այս ֆայլը. որոնման զտիչների և արդյունքի տիպերը (SearchFilters, SearchMaterial)։ Կանչում են /search էջը, նրա API-ները և հեռախոսի որոնումը։
