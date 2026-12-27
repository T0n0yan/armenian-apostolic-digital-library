-- Ծիսակարգեր (rites). Մեռելոցը և Գերեզմանօրհնեքը տեղափոխվում են «Թաղում և հիշատակության օրեր» (remembrance) էջ՝
-- տեքստը անփոփոխ։ Rites-ից հանվում են Հոգեհանգիստ, Մեռելոց, Գերեզմանօրհնեք քարտերը (հոգեհանգիստը արդեն remembrance-ում է),
-- մնացածը դասավորվում է տիրոջ կարգով, «Թաղում և հիշատակության օրեր» հղում-քարտը՝ վերջում (տիրոջ որոշում, 2026-12-18)։

UPDATE guides SET body_json = json_set(body_json, '$.blocks', (
  SELECT json_group_array(json(v)) FROM (
    SELECT value AS v, 0 AS grp, key AS k FROM json_each(guides.body_json, '$.blocks')
    UNION ALL
    SELECT r.value, 1, CASE json_extract(r.value, '$.id') WHEN 'mereloc' THEN 0 ELSE 1 END
      FROM guides AS src, json_each(src.body_json, '$.blocks') AS r
      WHERE src.slug = 'rites' AND json_extract(r.value, '$.id') IN ('mereloc', 'grave-blessing')
    ORDER BY grp, k
  )
))
WHERE slug = 'remembrance'
  AND NOT EXISTS (SELECT 1 FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') IN ('mereloc', 'grave-blessing'));

UPDATE guides SET body_json = json_set(body_json, '$.blocks', (
  SELECT json_group_array(json(v)) FROM (
    SELECT value AS v, key AS k, CASE json_extract(value, '$.id')
      WHEN 'house-blessing' THEN 1 WHEN 'blessing-of-water' THEN 2 WHEN 'blessing-of-grapes' THEN 3
      WHEN 'matagh' THEN 4 WHEN 'andastan' THEN 5 WHEN 'palm-sunday' THEN 6 WHEN 'candlemas' THEN 7
      WHEN 'mothers-forty' THEN 8 WHEN 'cross-blessing' THEN 9 WHEN 'navakatik' THEN 10
      WHEN 'burial' THEN 99 ELSE 50 END AS pos
    FROM json_each(guides.body_json, '$.blocks')
    WHERE json_extract(value, '$.id') NOT IN ('requiem', 'mereloc', 'grave-blessing')
    ORDER BY pos, k
  )
))
WHERE slug = 'rites';

UPDATE guides SET body_json = json_set(body_json,
  '$.blocks[' || (SELECT key FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'burial') || '].text',
  'Թաղման կարգը, հոգեհանգիստը, Մեռելոցը, գերեզմանօրհնեքը և հիշատակության օրերը (Այգուց, Յոթնօրեք, Քառասունք, Տարելից)՝ մանրամասն ներկայացված են առանձին բաժնում։',
  '$.blocks[' || (SELECT key FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'burial') || '].links[0].title',
  'Անցնել բաժին')
WHERE slug = 'rites'
  AND EXISTS (SELECT 1 FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'burial' AND json_extract(value, '$.links[0].url') = '/church/remembrance');
