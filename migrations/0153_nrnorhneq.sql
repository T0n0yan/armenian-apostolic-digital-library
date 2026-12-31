-- 0153. «Ծիսակարգեր» էջ. նոր կարգ՝ «Նռնօրհնեք», «Խաղողօրհնեք»-ից անմիջապես հետո։ Մյուս կարգերի տեքստը չի փոխվում։
-- Տեքստը՝ միայն Մայր Աթոռի (armenianchurch.org, տեղեկատվական համակարգ) և qahana.am-ի (post/4039, post/3278) նյութերից. էջում հղում չկա (տիրոջ որոշում, 2026-12-31)։ «Կանոն»/«Ավանդույթ» պիտակ չկա. ⚑ Ճշտել քահանայի հետ։

UPDATE guides SET body_json = json_set(body_json, '$.blocks', json((
  SELECT json_group_array(json(v)) FROM (
    SELECT value AS v, key * 2 AS pos FROM json_each(guides.body_json, '$.blocks')
    UNION ALL
    SELECT '{"id":"blessing-of-pomegranates","title":"Նռնօրհնեք","text":"Նռան օրհնության կարգ է, որը կատարվում է Հայ Առաքելական բոլոր եկեղեցիներում։ Հաստատվել է Գարեգին Բ Ամենայն Հայոց Կաթողիկոսի տնօրինությամբ։","when":"Ամանորի գիշերը (դեկտեմբերի 31-ին, ժամը 24:00-ին)՝ Հանրապետական մաղթանքի ավարտին։","why":"Քրիստոնեական խորհրդաբանության մեջ նուռը Հիսուս Քրիստոսի հեղած արյան խորհրդապատկերն է և խորհրդանշում է նաև Տիրոջ Հարությունն ու Աստծո շնորհների բազմազանությունը։ Հայոց Եկեղեցու վարդապետների և հայրերի մեկնություններում նռան հատիկները Եկեղեցու բազում անդամներն են՝ կեղևով միավորված մեկ Եկեղեցու մեջ։ Նռան դառը կեղևը խորհրդանշում է Հին Կտակարանի Օրենքն ու մարգարեությունները, իսկ կարմրագույն հատիկները՝ Սուրբ Ավետարանը։ Հայկական ավանդության մեջ նուռը ազգային խորհրդանիշ է՝ կյանքի, ծաղկունքի և առատության իմաստով։"}',
      (SELECT key * 2 + 1 FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'blessing-of-grapes')
    ORDER BY pos
  )
))), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'rites'
  AND EXISTS (SELECT 1 FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'blessing-of-grapes')
  AND NOT EXISTS (SELECT 1 FROM json_each(guides.body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'blessing-of-pomegranates');

-- Ինչ է անում այս ֆայլը. ավելացնում է Նռնօրհնեքը guides աղյուսակի rites գրառման մեջ։ Կիրառվում է D1-ում deploy-ի ժամանակ։
