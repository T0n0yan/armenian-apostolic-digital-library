-- 0133. «Եկեղեցու կառուցվածքը»՝ տեսակների ցանկում նոր տող՝ «Եռաստիճան տանիքով բազիլիկ» (տիրոջ որոշում, 2026-12-25)։
-- Դրվում է «Բազիլիկ» տողից հետո։ Եթե տողն արդեն կա կամ տերը «Բազիլիկ» տողը փոխել է, ոչինչ չի փոխվում։
UPDATE guides SET
  body_json = json_set(body_json, '$.blocks', json((
    SELECT json_group_array(json(CASE json_extract(value, '$.id')
      WHEN 'types' THEN json_set(value, '$.text', replace(json_extract(value, '$.text'), 'մեկ կամ երեք նավով (Երերույք)', 'մեկ կամ երեք նավով (Երերույք)
- Եռաստիճան տանիքով բազիլիկ՝ եռանավ, միջին նավը կողքիններից բարձր է, և ամեն նավ իր տանիքն ունի (Ծիծեռնավանք)'))
      ELSE value END))
    FROM json_each(guides.body_json, '$.blocks')
  ))),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'structure' AND json_valid(body_json) AND body_json NOT LIKE '%Եռաստիճան տանիքով%';

-- Ինչ է անում այս ֆայլը. ավելացնում է եկեղեցու մեկ տեսակ, որի օրինակը Ծիծեռնավանքի 3D մոդելն է. կրկնելը անվտանգ է։
