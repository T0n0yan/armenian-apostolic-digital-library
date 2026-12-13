// Telegram-ի MTProto ադապտերը բաժանված է gramjs-adapter/ պանակում։
// Այս ֆայլը մուտքն է, որ հին import-ները նույնը մնան։
export { GramJsTelegramAdapter } from "./gramjs-adapter/adapter";
export { floodWaitSeconds, probeUnknownMediaSize, teleprotoDownloadParameters } from "./gramjs-adapter/download";
export { messageAuthor } from "./gramjs-adapter/message";
export { mapFormattedText } from "./gramjs-adapter/text";

// Ինչ է անում այս ֆայլը. միայն վերաարտահանում է gramjs-adapter/ պանակի մասերը։
// Այն կանչում են cloud-import.ts-ը, diagnose-topic.ts-ը և թեստերը։
