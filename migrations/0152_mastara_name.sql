-- 0152. Մաստարայի եկեղեցու անունը սրբավայրերում՝ «Յովհաննես» → «Հովհաննես» (տիրոջ որոշում, 2026-12-31)։
UPDATE places SET
  name = 'Սուրբ Հովհաննես եկեղեցի',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-yovhannes-ekeghetsi' AND name = 'Սուրբ Յովհաննես եկեղեցի';

-- Ինչ է անում այս ֆայլը. ուղղում է մեկ սրբավայրի անունը (/places/surb-yovhannes-ekeghetsi), հասցեն չի փոխվում. կրկնելը անվտանգ է։
