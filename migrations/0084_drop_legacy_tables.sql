-- Հին աղյուսակների ջնջում (տիրոջ որոշում, 2026-12-13)։ Բացառություն «միայն ավելացնող» կանոնից։
-- Կոդը դրանք չի կարդում 0010-ից (Telegram) և 0013-ից հետո (sacred_*). սրբավայրերը՝ places-ում,
-- բաժինները՝ library_* աղյուսակներում։ Պռոդում 2026-12-13-ին (Storage report). 8-ը դատարկ են,
-- categories-ում 7 հին բաժնի անուն կա, որոնք ոչ մի տեղ չեն ցուցադրվում։
-- Հերթականությունը՝ նախ «երեխաները» (foreign key-երով), հետո «ծնողները»։
DROP TABLE IF EXISTS sacred_place_photos;
DROP TABLE IF EXISTS sacred_place_submissions;
DROP TABLE IF EXISTS sacred_places;
DROP TABLE IF EXISTS telegram_review_items;
DROP TABLE IF EXISTS telegram_post_category_mappings;
DROP TABLE IF EXISTS telegram_hashtag_mappings;
DROP TABLE IF EXISTS telegram_topics;
DROP TABLE IF EXISTS telegram_sources;
DROP TABLE IF EXISTS categories;

-- Ինչ է անում այս ֆայլը. բազայից ջնջում է 9 չօգտագործվող հին աղյուսակ։ Կիրառում է Deploy-ը (wrangler d1 migrations apply)։
