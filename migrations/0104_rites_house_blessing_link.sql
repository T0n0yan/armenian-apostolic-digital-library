-- Ծիսակարգեր. «Տնօրհնեք» քարտից հղում դեպի «Ուզում ենք տնօրհնեք» քայլ առ քայլ էջը (/church/when/house-blessing),
-- որովհետև այդ ուղեցույցը այլևս rites էջում չի երևում (տիրոջ խնդրանքով, 2026-12-18)։

UPDATE guides SET body_json = json_insert(body_json,
  '$.blocks[' || (SELECT key FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'house-blessing') || '].links[#]',
  json_object('title', 'Ուզում ենք տնօրհնեք՝ քայլ առ քայլ', 'url', '/church/when/house-blessing'))
WHERE slug = 'rites'
  AND EXISTS (SELECT 1 FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'house-blessing')
  AND NOT EXISTS (SELECT 1 FROM json_each(guides.body_json, '$.blocks') AS b, json_each(b.value, '$.links') AS l
    WHERE json_extract(b.value, '$.id') = 'house-blessing' AND json_extract(l.value, '$.url') = '/church/when/house-blessing');
