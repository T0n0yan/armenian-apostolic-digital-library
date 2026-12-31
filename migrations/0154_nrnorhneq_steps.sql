-- 0154. Նռնօրհնեքի էջում երկու ավելացում (տիրոջ խոսքով, 2026-12-31)։ Մնացած տեքստը չի փոխվում։
-- 1. Նոր մաս «Ընթացքը»՝ քահանան օրհնում է եկեղեցում դրված և հավատացյալների բերած նռները (qahana.am, post/4039)։
-- 2. «կարմրագույն հատիկները» → «քաղցր ու կարմրագույն հատիկները» (Ասողիկ աբեղա Կարապետյան, ter-hambardzum.net)։
-- Օրհնված նուռը բաժանելու մասին չի գրվել. ընդհանուր կարգ լինելը հաստատված չէ. ⚑ Ճշտել քահանայի հետ։

UPDATE guides SET body_json = json_set(body_json, '$.blocks', json((
  SELECT json_group_array(json(v)) FROM (
    SELECT key AS pos, CASE WHEN json_extract(value, '$.id') = 'blessing-of-pomegranates' THEN json_set(value,
      '$.steps', 'Արարողության ընթացքում քահանան օրհնում է եկեղեցում դրված և հավատացյալների բերած նռները։',
      '$.why', replace(json_extract(value, '$.why'), 'իսկ կարմրագույն հատիկները', 'իսկ քաղցր ու կարմրագույն հատիկները'))
      ELSE value END AS v
    FROM json_each(guides.body_json, '$.blocks')
    ORDER BY key
  )
))), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'rites'
  AND EXISTS (SELECT 1 FROM json_each(guides.body_json, '$.blocks')
    WHERE json_extract(value, '$.id') = 'blessing-of-pomegranates' AND json_extract(value, '$.steps') IS NULL);

-- Ինչ է անում այս ֆայլը. լրացնում է Նռնօրհնեքի տեքստը guides աղյուսակի rites գրառման մեջ։ Կիրառվում է D1-ում deploy-ի ժամանակ։
