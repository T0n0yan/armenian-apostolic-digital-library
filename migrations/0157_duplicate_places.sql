-- 0157. Քարտեզի ևս երեք սխալ նշան թաքցված է (տիրոջ խոսքով, 2026-12-31). ոչ Google Maps-ում կան, ոչ Yandex Maps-ում։
-- 1. Թալին, Սուրբ Գևորգ՝ կրկնակ (OSM w422285120)։ Ճիշտը surb-gevorg-ekeghetsi-talin-ն է, երկրորդը 77 մ հեռու ուրիշ շենքի վրա է։
-- 2. Սվերդլով, Սուրբ Գևորգ՝ կրկնակ (OSM n5077514412)։ Ճիշտը surb-gevorg-ekeghetsi-sverdlov-ն է, երկրորդը 580 մ հեռու է, շենք չկա։
-- 3. Ստեփանավան, Սուրբ Գևորգ (OSM w294083512)՝ Սուրբ Սարգսից 81 մ հեռու. երկու քարտեզն էլ այդտեղ միայն Սուրբ Սարգիսն ունեն։
-- Ոչինչ չի ջնջվում, միայն published = 0. ադմինում (/admin/places) կարելի է հետ բերել։

INSERT OR IGNORE INTO place_visits (user_id, place_id, visited_at)
SELECT user_id, 'surb-gevorg-ekeghetsi-talin', visited_at FROM place_visits
WHERE place_id = 'ekeghetsi-surb-gevorg' AND EXISTS (SELECT 1 FROM places WHERE id = 'surb-gevorg-ekeghetsi-talin' AND published = 1);

INSERT OR IGNORE INTO place_visits (user_id, place_id, visited_at)
SELECT user_id, 'surb-gevorg-ekeghetsi-sverdlov', visited_at FROM place_visits
WHERE place_id = 'surb-gevorg-ekeghetsi-sverdlov-sverdlov' AND EXISTS (SELECT 1 FROM places WHERE id = 'surb-gevorg-ekeghetsi-sverdlov' AND published = 1);

UPDATE places SET published = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE (id = 'ekeghetsi-surb-gevorg' AND osm_id = 'w422285120'
    AND EXISTS (SELECT 1 FROM places WHERE id = 'surb-gevorg-ekeghetsi-talin' AND published = 1))
  OR (id = 'surb-gevorg-ekeghetsi-sverdlov-sverdlov' AND osm_id = 'n5077514412'
    AND EXISTS (SELECT 1 FROM places WHERE id = 'surb-gevorg-ekeghetsi-sverdlov' AND published = 1))
  OR (id = 'surb-gevorg-ekeghetsi-stepanavan' AND osm_id = 'w294083512'
    AND EXISTS (SELECT 1 FROM places WHERE id = 'surb-sargis-ekeghetsi-stepanavan' AND published = 1));

-- Ինչ է անում այս ֆայլը. թաքցնում է երեք սխալ սրբավայր և «Եղել եմ» նշումները տալիս ճիշտ եկեղեցիներին. կրկնելը անվտանգ է։
