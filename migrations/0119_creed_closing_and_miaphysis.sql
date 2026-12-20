-- 0119. Հավատո հանգանակ. գրաբարին և աշխարհաբարին ավելացվում են Պատարագի ավարտական մասերը («Իսկ որք ասենն…»՝ սարկավագ,
-- «Իսկ մեք փառաւորեսցուք…»՝ քահանա. աղբյուր՝ Պատարագամատույց, 6:11–6:12), աշխարհաբարը՝ ⚑-ով։ «Քրիստոս» բլոկին՝
-- «Մի բնութիւն Բանին մարմնացեալ» բանաձևը։ Տիրոջ որոշում (2026-12-19)։

UPDATE guides SET body_json = json_set(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'creed') || '].prayer',
    json_extract(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'creed') || '].prayer') || char(10) || char(10) || 'Սարկավագը. Իսկ որք ասենն՝ էր երբեմն յորժամ ոչ էր Որդին, կամ էր երբեմն յորժամ ոչ էր Սուրբ Հոգին, կամ թէ յոչէից եղեն, կամ յայլմէ էութենէ ասեն լինել զՈրդին Աստուծոյ եւ կամ զՍուրբ Հոգին, եւ թէ փոփոխելիք են կամ այլայլելիք, զայնպիսիսն նզովէ կաթուղիկէ եւ առաքելական սուրբ Եկեղեցի։' || char(10) || char(10) || 'Քահանան. Իսկ մեք փառաւորեսցուք, որ յառաջ քան զյաւիտեանս, երկիրպագանելով սրբոյ Երրորդութեանն եւ մի Աստուածութեանն՝ Հօր եւ Որդւոյ եւ Հոգւոյն Սրբոյ, այժմ եւ միշտ եւ յաւիտեանս յաւիտենից. ամէն։'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'creed' AND (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'creed') IS NOT NULL AND instr(json_extract(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'creed') || '].prayer'), 'Իսկ որք ասենն') = 0;

UPDATE guides SET body_json = json_set(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'creed-modern') || '].prayer',
    json_extract(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'creed-modern') || '].prayer') || char(10) || char(10) || 'Սարկավագը. Իսկ նրանց, ովքեր ասում են, թե եղել է ժամանակ, երբ Որդին չկար, կամ եղել է ժամանակ, երբ Սուրբ Հոգին չկար, կամ թե նրանք ոչնչից են եղել, կամ թե Աստծո Որդին կամ Սուրբ Հոգին այլ էությունից են, կամ թե փոփոխելի ու այլայլելի են, այդպիսիներին նզովում է ընդհանրական և առաքելական Սուրբ Եկեղեցին։' || char(10) || char(10) || 'Քահանան. Իսկ մենք փառավորենք Նրան, ով հավիտյաններից առաջ է, երկրպագելով Սուրբ Երրորդությանը և միակ Աստվածությանը՝ Հորը, Որդուն և Սուրբ Հոգուն, այժմ և միշտ և հավիտյանս հավիտենից։ Ամեն։' || char(10) || char(10) || '⚑ Ճշտել. այս երկու մասի աշխարհաբար թարգմանությունը մերն է, Մայր Աթոռի հրապարակածում դրանք չկան։'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'creed' AND (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'creed-modern') IS NOT NULL AND instr(json_extract(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'creed-modern') || '].prayer'), 'Իսկ նրանց, ովքեր') = 0;

UPDATE guides SET body_json = json_set(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'christ') || '].text',
    json_extract(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'christ') || '].text') || ' Հայոց Եկեղեցին դավանում է Աղեքսանդրիայի Ս. Կյուրեղի բանաձևը՝ «Մի բնութիւն Բանին մարմնացեալ». Քրիստոսում աստվածայինն ու մարդկայինը միացած են անշփոթ, անբաժանելի և անփոփոխելի։ Սա միաբնակություն չէ. Եւտիքեսի ուսմունքը Հայոց Եկեղեցին նույնպես նզովում է։'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE slug = 'creed' AND (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'christ') IS NOT NULL AND instr(json_extract(body_json, '$.blocks[' || (SELECT key FROM json_each(body_json, '$.blocks') WHERE json_extract(value, '$.id') = 'christ') || '].text'), 'Մի բնութիւն Բանին') = 0;

-- Ինչ է անում այս ֆայլը. լրացնում է «Հավատո հանգանակ և դավանանք» էջի տեքստերը։
-- Կիրառվում է D1-ում deploy-ի ժամանակ (wrangler d1 migrations)։
