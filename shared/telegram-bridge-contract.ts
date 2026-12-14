// Telegram-ի և կայքի միջև ընդհանուր տիպերի և id-ների մուտքի կետ. մասերը՝ shared/telegram-bridge-contract/ թղթապանակում։
export * from "./telegram-bridge-contract/categories";
export * from "./telegram-bridge-contract/content";
export * from "./telegram-bridge-contract/search";
export * from "./telegram-bridge-contract/post";
export * from "./telegram-bridge-contract/ids";

// Ինչ է անում այս ֆայլը. մեկ տեղից տալիս է բաժինները, գրառման տիպերը, որոնման արդյունքի ստուգումը և id-ների ֆունկցիաները։
// Կանչում են app/, shared/telegram-search/, services/telegram-bridge/ և tests/ ֆայլերը (~60 ֆայլ)։
