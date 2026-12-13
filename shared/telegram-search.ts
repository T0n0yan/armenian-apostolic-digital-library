// Որոնման մուտքի կետը. մասերը՝ shared/telegram-search/ թղթապանակում։
export type {
  ParsedTelegramSearchQuery, RankedTelegramSearchMatch, SearchableTelegramDocument, SearchableTelegramFieldKind, StoredSearchField, StoredSearchMatch,
} from "./telegram-search/common";
export { createSearchableTelegramDocument } from "./telegram-search/document";
export { locateStoredSearchHit } from "./telegram-search/locate";
export {
  matchSearchableTelegramDocument, matchSearchableText, matchStoredSearchFields, messageIdSearchMatch, searchScoreRank, searchStem,
} from "./telegram-search/match";
export {
  armenianToLatin, foldOrthography, foldOrthographyItems, foldSpelling, foldedMatches, latinToArmenian, normalizeTelegramSearchText,
  parseTelegramSearchQuery, searchAliases,
} from "./telegram-search/spelling";

// Ինչ է անում այս ֆայլը. Telegram-ի նյութերի որոնումը (նորմալացում, համընկնում, ընդգծում)՝ մեկ մուտքի կետ։
// Կանչում են կայքի որոնումը (app/data/*search*), cloud-sync-ը և թեստերը։ Կոդը՝ shared/telegram-search/ մասերում։
