-- Սրբավայրերի անունների ուղղագրություն (2026-12-12)։ Միայն ակնհայտ սխալներ.
-- տառասխալ, փոքրատառ սկիզբ, «սբ.» կրճատում, լատինատառ կցորդներ։ Հասցեները (id) չեն փոխվում։
-- Ամեն տող փոխում է միայն եթե անունը դեռ հինն է (ադմինում արդեն ուղղվածը չի վերագրվում)։
UPDATE places SET name = 'Սուրբ Կիրակի եկեղեցի' WHERE id = 'srvrb-kiraki-ekeghetsi' AND trim(name) = 'Սռւրբ Կիրակի եկեղեցի';
UPDATE places SET name = 'Սուրբ Աստվածածին' WHERE id = 'surb-astvatsatsin-erevan' AND trim(name) = 'սուրբ Աստվածածին';
UPDATE places SET name = 'Սուրբ Հովհաննես' WHERE id = 'surb-hovhannes-ijevan' AND trim(name) = 'սուրբ Հովհաննես';
UPDATE places SET name = 'Սուրբ Աստվածածին եկեղեցի' WHERE id = 'sb-astvatsatsin-ekeghetsi' AND trim(name) = 'սբ. Աստվածածին եկեղեցի';
UPDATE places SET name = 'Սուրբ Սարգիս եկեղեցի' WHERE id = 'surb-sargis-ekeghetsinam' AND trim(name) = 'Սուրբ Սարգիս Եկեղեցիnam';
UPDATE places SET name = 'Սուրբ Թադևոս եկեղեցի' WHERE id = 'surb-tadevos-ekeghetsin' AND trim(name) = 'Սուրբ Թադեւոս Եկեղեցին';
UPDATE places SET name = 'Հերոս Գոռ Աբազյանի և Հերոս Արտակ Հակոբջանյանի հուշակոթող'
  WHERE id = 'heros-gor-abazyani-ev-heros-artak-hakobjanyani-hushakotogh' AND trim(name) = 'հերոս Գոռ Աբազյանի և Հերոս Արտակ Հակոբջանյանի հուշակոթող';
UPDATE places SET name = 'Առուճի վանք' WHERE id = 'aruchi-vank-aruchavank' AND trim(name) = 'Առուճի վանք (Aruchavank)';
UPDATE places SET name = 'Արկազի Սուրբ Խաչ' WHERE id = 'surb-khach-arkazi-surb-khach' AND trim(name) = 'Սուրբ Խաչ ( Arkazi Surb Khach)';
UPDATE places SET name = 'Սուրբ Աստվածածին եկեղեցի'
  WHERE id = 'surb-astvatsatsin-ekeghetsi-holy-mother-of-god-church' AND trim(name) = 'Սուրբ Աստվածածին եկեղեցի (Holy Mother of God Church)';
-- Բնակավայրի անվան սեռական հոլովը («ա»-ով վերջացող՝ «-այի»)։
UPDATE places SET region = replace(region, 'Մալիշկաի մոտ', 'Մալիշկայի մոտ') WHERE region LIKE '%Մալիշկաի մոտ';
UPDATE places SET region = replace(region, 'Չիվաի մոտ', 'Չիվայի մոտ') WHERE region LIKE '%Չիվաի մոտ';

-- ── Ինչ է անում այս ֆայլը ──
-- Ուղղում է 10 սրբավայրի անվան և 2 բնակավայրի («…այի մոտ») ուղղագրությունը։ Կասկածելիները («արահավոր եկեղեցի», անանուն «եկեղեցի»
-- Առինջում) այստեղ չեն. դրանք ուղղում է տերը ադմինում (/admin/places)։
