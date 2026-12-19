-- 0121. «Թաղում և հիշատակության օրեր». «Թաղման կարգ»-ը Մաշտոցի կարգ է՝ «Կանոն» (ոչ «Ավանդույթ»), և նոր հարց՝
-- ի՞նչ սովորույթներ են հակասում քրիստոնեական թաղմանը։ Տիրոջ որոշում (2026-12-19)։
UPDATE guides SET body_json = json_set(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'funeral') || '].tag', 'canon'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'remembrance' AND (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'funeral') IS NOT NULL;

UPDATE guides SET body_json = json_insert(body_json, '$.faq[#]', json('{"q": "Ի՞նչ սովորույթներ են հակասում քրիստոնեական թաղմանը։", "a": "Եկեղեցին չի ընդունում գերեզմանին օղի, ծխախոտ կամ ուտելիք թողնելը, դագաղի մեջ փող կամ իրեր դնելը, հոգեճաշը խնջույքի վերածելը շատ ոգելից խմիչքով, մեկ տարի ամեն շաբաթ գերեզման «պարտադիր» գնալը և սգո օրերին եկեղեցուց հեռու մնալը։ Հակառակը՝ ննջեցյալին ամենամեծ օգնությունը Սուրբ Պատարագն ու հոգեհանգիստն են, աղոթքն ու ողորմությունը նրա անունով։"}')),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'remembrance' AND json_type(body_json, '$.faq') = 'array'
  AND NOT EXISTS (SELECT 1 FROM json_each(body_json, '$.faq') WHERE instr(json_extract(value, '$.q'), 'հակասում քրիստոնեական թաղմանը') > 0);

-- Ինչ է անում այս ֆայլը. ուղղում է թաղման կարգի պիտակը և ավելացնում սովորույթների մասին հարցը։
-- Կիրառվում է D1-ում deploy-ի ժամանակ (wrangler d1 migrations)։
