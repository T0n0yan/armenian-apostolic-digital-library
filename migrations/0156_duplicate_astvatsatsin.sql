-- 0156. Վաղարշապատի Սուրբ Աստվածածին եկեղեցին քարտեզում երկու անգամ էր (տիրոջ խոսքով, 2026-12-31)։
-- Ճիշտը շենքն է՝ Նար-Դոսի 1 (OSM w386440981)։ Երկրորդը (OSM n4946723723) 85 մ հեռու կետ է Աթաբեկյան փողոցի եզրին, շենք չկա։
-- Կրկնակը չի ջնջվում, միայն թաքցվում է. այդպես OSM-ի նոր ներմուծումն էլ այն չի վերադարձնի։

INSERT OR IGNORE INTO place_visits (user_id, place_id, visited_at)
SELECT user_id, 'surb-astvatsatsin-ekeghetsi-vagharshapat', visited_at FROM place_visits
WHERE place_id = 'surb-astvatsatsin-vagharshapat'
  AND EXISTS (SELECT 1 FROM places WHERE id = 'surb-astvatsatsin-ekeghetsi-vagharshapat' AND published = 1);

UPDATE places SET published = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-astvatsatsin-vagharshapat' AND osm_id = 'n4946723723'
  AND EXISTS (SELECT 1 FROM places WHERE id = 'surb-astvatsatsin-ekeghetsi-vagharshapat' AND published = 1);

-- Ինչ է անում այս ֆայլը. թաքցնում է մեկ կրկնակ սրբավայր և «Եղել եմ» նշումները տալիս ճիշտ եկեղեցուն. կրկնելը անվտանգ է։
