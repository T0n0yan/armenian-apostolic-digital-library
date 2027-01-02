-- 0165. Քանդակների, խաչքարերի և ներսի նոր լուսանկարներ ութ սրբավայրի էջին (տիրոջ խնդրանքով, 2027-01-02)։
-- Տեքստը չի փոխվում. միայն «Լուսանկարները՝ …» տողին ավելանում են նոր հեղինակների անունները։
-- Ֆայլերը R2-ում պետք է լինեն այս migration-ից առաջ։ Կրկնելիս նույն նկարը երկրորդ անգամ չի ավելանում։

UPDATE places SET
  photos_json = json_insert(photos_json, '$[#]', 'places/surb-hripsime-ekeghetsi/photo-wiki-9.webp', '$[#]', 'places/surb-hripsime-ekeghetsi/photo-wiki-10.webp', '$[#]', 'places/surb-hripsime-ekeghetsi/photo-wiki-11.webp'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-hripsime-ekeghetsi' AND photos_json LIKE '%/surb-hripsime-ekeghetsi/photo-wiki-1.webp%' AND photos_json NOT LIKE '%/surb-hripsime-ekeghetsi/photo-wiki-9.webp%';

UPDATE places SET
  photos_json = json_insert(photos_json, '$[#]', 'places/surb-gayane-ekeghetsi/photo-wiki-8.webp', '$[#]', 'places/surb-gayane-ekeghetsi/photo-wiki-9.webp', '$[#]', 'places/surb-gayane-ekeghetsi/photo-wiki-10.webp', '$[#]', 'places/surb-gayane-ekeghetsi/photo-wiki-11.webp', '$[#]', 'places/surb-gayane-ekeghetsi/photo-wiki-12.webp'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-gayane-ekeghetsi' AND photos_json LIKE '%/surb-gayane-ekeghetsi/photo-wiki-1.webp%' AND photos_json NOT LIKE '%/surb-gayane-ekeghetsi/photo-wiki-8.webp%';

UPDATE places SET
  photos_json = json_insert(photos_json, '$[#]', 'places/shoghakat/photo-wiki-10.webp', '$[#]', 'places/shoghakat/photo-wiki-11.webp', '$[#]', 'places/shoghakat/photo-wiki-12.webp', '$[#]', 'places/shoghakat/photo-wiki-13.webp', '$[#]', 'places/shoghakat/photo-wiki-14.webp'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'shoghakat' AND photos_json LIKE '%/shoghakat/photo-wiki-1.webp%' AND photos_json NOT LIKE '%/shoghakat/photo-wiki-10.webp%';

UPDATE places SET
  description = replace(description, 'Raffi Kojian (CC BY 2.5), Wikimedia', 'Raffi Kojian (CC BY 2.5), Shaun Dunphy (CC BY-SA 2.0), Wikimedia'),
  photos_json = json_insert(photos_json, '$[#]', 'places/geghardi-vank/photo-wiki-11.webp', '$[#]', 'places/geghardi-vank/photo-wiki-12.webp', '$[#]', 'places/geghardi-vank/photo-wiki-13.webp', '$[#]', 'places/geghardi-vank/photo-wiki-14.webp', '$[#]', 'places/geghardi-vank/photo-wiki-15.webp'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'geghardi-vank' AND photos_json LIKE '%/geghardi-vank/photo-wiki-1.webp%' AND photos_json NOT LIKE '%/geghardi-vank/photo-wiki-11.webp%';

UPDATE places SET
  description = replace(description, 'Armineaghayan, Wikimedia', 'Armineaghayan, Yerevantsi, Wikimedia'),
  photos_json = json_insert(photos_json, '$[#]', 'places/noravank/photo-wiki-10.webp', '$[#]', 'places/noravank/photo-wiki-11.webp', '$[#]', 'places/noravank/photo-wiki-12.webp', '$[#]', 'places/noravank/photo-wiki-13.webp', '$[#]', 'places/noravank/photo-wiki-14.webp'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'noravank' AND photos_json LIKE '%/noravank/photo-wiki-1.webp%' AND photos_json NOT LIKE '%/noravank/photo-wiki-10.webp%';

UPDATE places SET
  description = replace(description, 'Well-read MountainMan (CC BY-SA 4.0)', 'Well-read MountainMan, Pandukht (CC BY-SA 4.0)'),
  photos_json = json_insert(photos_json, '$[#]', 'places/tatevi/photo-wiki-10.webp', '$[#]', 'places/tatevi/photo-wiki-11.webp', '$[#]', 'places/tatevi/photo-wiki-12.webp', '$[#]', 'places/tatevi/photo-wiki-13.webp', '$[#]', 'places/tatevi/photo-wiki-14.webp', '$[#]', 'places/tatevi/photo-wiki-15.webp', '$[#]', 'places/tatevi/photo-wiki-16.webp'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'tatevi' AND photos_json LIKE '%/tatevi/photo-wiki-1.webp%' AND photos_json NOT LIKE '%/tatevi/photo-wiki-10.webp%';

UPDATE places SET
  description = replace(description, 'Celstrzel, RG72 (CC BY-SA 4.0)', 'Celstrzel, RG72, Diego Delso, Merisargsyan (CC BY-SA 4.0)'),
  photos_json = json_insert(photos_json, '$[#]', 'places/sevanavank/photo-wiki-8.webp', '$[#]', 'places/sevanavank/photo-wiki-9.webp', '$[#]', 'places/sevanavank/photo-wiki-10.webp'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'sevanavank' AND photos_json LIKE '%/sevanavank/photo-wiki-1.webp%' AND photos_json NOT LIKE '%/sevanavank/photo-wiki-8.webp%';

UPDATE places SET
  description = replace(description, 'Gerd Eichmann, RG72 (CC BY-SA 4.0)', 'Gerd Eichmann, RG72, Beko, Aleksey Chalabyan a.k.a Xelgen (CC BY-SA 4.0), Palickap (CC BY 4.0)'),
  photos_json = json_insert(photos_json, '$[#]', 'places/khor-virap/photo-wiki-8.webp', '$[#]', 'places/khor-virap/photo-wiki-9.webp', '$[#]', 'places/khor-virap/photo-wiki-10.webp', '$[#]', 'places/khor-virap/photo-wiki-11.webp'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'khor-virap' AND photos_json LIKE '%/khor-virap/photo-wiki-1.webp%' AND photos_json NOT LIKE '%/khor-virap/photo-wiki-8.webp%';

-- Ինչ է անում այս ֆայլը. ավելացնում է 37 լուսանկար 0162-ի էջերին (/places/…)։
