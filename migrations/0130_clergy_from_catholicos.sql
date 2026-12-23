-- 0130. «Հոգևորականների աստիճաններ»՝ Կաթողիկոսից ներքև (տիրոջ որոշում, 2026-12-23)։ Փոխվում է միայն հերթականությունը.
-- տեքստերն ու աստիճանի համարները («9. Կաթողիկոս» … «1. Դռնապան») նույնն են, տիտղոսները մնում են վերջում։
UPDATE guides SET
  description = 'Ինը աստիճանը՝ Կաթողիկոսից մինչև դռնապան, և տիտղոսները',
  body_json = json_set(body_json, '$.blocks', (
    SELECT json_group_array(json(block)) FROM (
      SELECT value AS block FROM json_each(guides.body_json, '$.blocks')
      ORDER BY CAST(json_extract(value, '$.title') AS INTEGER) DESC, key
    )
  ))
WHERE slug = 'clergy' AND json_valid(body_json);

-- Ինչ է անում այս ֆայլը. շրջում է /church/clergy էջի հերթականությունը. կրկնելը անվտանգ է։
