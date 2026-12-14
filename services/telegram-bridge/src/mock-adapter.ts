// Կեղծ Telegram adapter-ի մուտքի կետ. մասերը՝ mock-adapter/ թղթապանակում (`adapter`, `fixtures`, `cursor`)։
export { MOCK_TELEGRAM_POSTS, CHAT_ID as MOCK_CHAT_ID, VIDEO_SIZE as MOCK_VIDEO_SIZE } from "./mock-adapter/fixtures";
export { MockTelegramAdapter } from "./mock-adapter/adapter";

// Ինչ է անում այս ֆայլը. մեկ տեղից տալիս է կեղծ Telegram-ը և դրա փորձնական գրառումները։
// Կանչում են միայն թեստերը (tests/cloud-sync-*, tests/library-*, tests/search-hits.test.ts, tests/cloud-library-seed.ts)։
