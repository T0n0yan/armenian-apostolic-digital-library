// Համաժամեցման մուտքի կետ. մասերը՝ cloud-sync/ թղթապանակում (`run`, `post`, `hash`, `types`)։
export type { SyncCheckpoint, SyncRunMode, SyncMaterial, SyncMediaUpload, CloudLibrarySyncTarget, PublisherPolicy, AuthorTally, CloudSyncOptions, ChangeSyncOptions } from "./cloud-sync/types";
export { mayPublish } from "./cloud-sync/post";
export { telegramMaterialContentHash, cloudMediaObjectKey } from "./cloud-sync/hash";
export { syncTelegramLibrary, syncTelegramChanges } from "./cloud-sync/run";

// Ինչ է անում այս ֆայլը. Telegram → D1/R2 համաժամեցման մուտքը. մեկ տեղից տալիս է տիպերը, hash-ը և համաժամեցման ֆունկցիաները։
// Կանչում են cloud-import.ts, wrangler-cloud-target.ts և tests/cloud-sync-*.test.ts ֆայլերը։
