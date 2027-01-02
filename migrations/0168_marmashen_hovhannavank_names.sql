-- Երկու վանքի անուն՝ տիրոջ որոշմամբ (2027-01-02)։
-- Մարմաշեն. գլխավոր եկեղեցին Կաթողիկեն է (հայերեն Վիքիպեդիա, Courtauld, Armenia Hidden Gems). «Սուրբ Պետրոս»-ը վերաբերում է հարավի փոքր եկեղեցուն։
-- Կետը նույնպես դրվում է Կաթողիկեի վրա (OpenStreetMap-ի եզրագծի կենտրոնը, մոտ 18 մետր հյուսիս)։
UPDATE places SET
  name = 'Մարմաշենի վանքի Կաթողիկե եկեղեցի',
  latitude = 40.842966,
  longitude = 43.755792,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-petros-ekeghetsi' AND trim(name) IN ('Մարմաշենի Սուրբ Պետրոս եկեղեցի', 'Սուրբ Պետրոս եկեղեցի');

-- Հովհաննավանք. գրելաձևը՝ ինչպես հայերեն Վիքիպեդիայում է, և՛ անունը, և՛ էջի տեքստը։
UPDATE places SET
  name = 'Հովհաննավանք',
  description = replace(description, 'Հովհանավանք', 'Հովհաննավանք'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'hovhanavank' AND trim(name) = 'Հովհանավանք';
