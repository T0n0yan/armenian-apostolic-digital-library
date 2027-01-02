-- Մարմաշենի Կաթողիկեի կետը քարտեզի վրա. 0168-ը սխալմամբ դրել էր հյուսիսի ավերված եկեղեցու վրա։
-- Ըստ OpenStreetMap-ի՝ Կաթողիկեն way 269613661-ն է. վերադարձվում է նրա կետը։
UPDATE places SET latitude = 40.842804, longitude = 43.755825
WHERE id = 'surb-petros-ekeghetsi' AND abs(latitude - 40.842966) < 0.00001 AND abs(longitude - 43.755792) < 0.00001;
