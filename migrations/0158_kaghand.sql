-- 0158. «Ծիսակարգեր» էջ. «Կաղանդ, Տարեմուտ»՝ «Նռնօրհնեք»-ից անմիջապես հետո։ Մյուս կարգերի տեքստը չի փոխվում։
-- Նախադասությունները բառացի են («Ս.»-ը բացված է «Սուրբ»). armenianchurch.ge («Կաղանդ, Տարեմուտ»), qahana.am (post/465՝ Պատարագը, post/2694՝ շաբաթապահքը)։
-- Քահանայի պատասխանին սպասող նախադասությունները չկան (docs/content/priest-questions-2026-12-27.md, Գ)։

UPDATE guides SET body_json = json_set(body_json, '$.blocks', json((
  SELECT json_group_array(json(v)) FROM (
    SELECT value AS v, key * 2 AS pos FROM json_each(guides.body_json, '$.blocks')
    UNION ALL
    SELECT '{"id":"new-year","title":"Կաղանդ, Տարեմուտ","text":"Հունվարի 1-ը մեր Փրկչի ծննդյան թվականի առաջին ամսվա առաջին օրն է։ Հայերն այն անվանում են Ամանոր, որը բուն հայկական բառ է, «ամ» նշանակում է տարի, այսինքն՝ նոր տարի։","when":"Հունվարի 1-ին։ Դեկտեմբերի 30-ից մինչև հունվարի 5-ը Սուրբ Ծննդյան շաբաթապահքն է։","steps":"Նոր տարվա առաջին օրը՝ հունվարի 1-ին, Առաքելական բոլոր եկեղեցիներում մատուցվում է Սուրբ և Անմահ Պատարագ, և պատշաճ է, որ քրիստոնյան աղոթքով սկսի տերունապարգև նոր տարին։"}',
      (SELECT key * 2 + 1 FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'blessing-of-pomegranates')
    ORDER BY pos
  )
))), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'rites'
  AND EXISTS (SELECT 1 FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'blessing-of-pomegranates')
  AND NOT EXISTS (SELECT 1 FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'new-year');

-- Ինչ է անում այս ֆայլը. ավելացնում է Կաղանդը guides աղյուսակի rites գրառման մեջ։ Կիրառվում է D1-ում deploy-ի ժամանակ։
