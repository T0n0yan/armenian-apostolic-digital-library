-- 0118. «Ծիսակարգեր» էջ. Խաղողօրհնեքը, Տեառնընդառաջի մոմերի օրհնությունը և Նավակատիքը «Ավանդույթ» չեն, այլ «Կանոն»
-- (կարգերը Մաշտոցում և Ժամագրքում են)։ Մատաղը մնում է «Ավանդույթ»։ Տիրոջ որոշում (2026-12-19)։

UPDATE guides SET body_json = json_set(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'blessing-of-grapes') || '].tag', 'canon'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'rites' AND (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'blessing-of-grapes') IS NOT NULL;

UPDATE guides SET body_json = json_set(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'candlemas') || '].tag', 'canon'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'rites' AND (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'candlemas') IS NOT NULL;

UPDATE guides SET body_json = json_set(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'navakatik') || '].tag', 'canon'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'rites' AND (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'navakatik') IS NOT NULL;

-- Ինչ է անում այս ֆայլը. փոխում է երեք ծիսակարգի պիտակը «Կանոն»-ի։
-- Կիրառվում է D1-ում deploy-ի ժամանակ (wrangler d1 migrations)։
