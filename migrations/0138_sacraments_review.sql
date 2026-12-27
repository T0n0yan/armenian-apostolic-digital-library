-- 0138. Տիրոջ որոշումները «Յոթ խորհուրդներ» բաժնի մասին (2026-12-26)։ Միայն հեռացում, տեղափոխում, կետադրություն և ենթավերնագրեր.
-- նոր միտք չկա։ Կրկնելը անվտանգ է։

-- Ազգականներ. «ծոռների» նախադասությունը հանվում է (կետ 9)
UPDATE guides SET body_json = replace(body_json, ' Նույնիսկ թույլատրելի հեռավոր ազգականների (օրինակ՝ ծոռների) ամուսնությունը բժշկական տեսանկյունից բարենպաստ չի համարվում։', '') WHERE instr(body_json, ' Նույնիսկ թույլատրելի հեռավոր ազգականների (օրինակ՝ ծոռների) ամուսնությունը բժշկական տեսանկյունից բարենպաստ չի համարվում։') > 0;
UPDATE guides SET summary = replace(summary, ' Նույնիսկ թույլատրելի հեռավոր ազգականների (օրինակ՝ ծոռների) ամուսնությունը բժշկական տեսանկյունից բարենպաստ չի համարվում։', '') WHERE instr(summary, ' Նույնիսկ թույլատրելի հեռավոր ազգականների (օրինակ՝ ծոռների) ամուսնությունը բժշկական տեսանկյունից բարենպաստ չի համարվում։') > 0;
UPDATE guide_questions SET answer = replace(answer, ' Նույնիսկ թույլատրելի հեռավոր ազգականների (օրինակ՝ ծոռների) ամուսնությունը բժշկական տեսանկյունից բարենպաստ չի համարվում։', '') WHERE instr(answer, ' Նույնիսկ թույլատրելի հեռավոր ազգականների (օրինակ՝ ծոռների) ամուսնությունը բժշկական տեսանկյունից բարենպաստ չի համարվում։') > 0;
UPDATE content_edits SET value = replace(value, ' Նույնիսկ թույլատրելի հեռավոր ազգականների (օրինակ՝ ծոռների) ամուսնությունը բժշկական տեսանկյունից բարենպաստ չի համարվում։', '') WHERE instr(value, ' Նույնիսկ թույլատրելի հեռավոր ազգականների (օրինակ՝ ծոռների) ամուսնությունը բժշկական տեսանկյունից բարենպաստ չի համարվում։') > 0;

-- Պսակ. ուղարկում էր ուրիշ էջ, իսկ պատասխանը նույն էջում է (կետ 17)
UPDATE guides SET body_json = replace(body_json, ' Երկրորդ պսակի բացառիկ դեպքերը՝ «Հաճախ տրվող հարցեր» էջում։', '') WHERE instr(body_json, ' Երկրորդ պսակի բացառիկ դեպքերը՝ «Հաճախ տրվող հարցեր» էջում։') > 0;
UPDATE guides SET summary = replace(summary, ' Երկրորդ պսակի բացառիկ դեպքերը՝ «Հաճախ տրվող հարցեր» էջում։', '') WHERE instr(summary, ' Երկրորդ պսակի բացառիկ դեպքերը՝ «Հաճախ տրվող հարցեր» էջում։') > 0;
UPDATE guide_questions SET answer = replace(answer, ' Երկրորդ պսակի բացառիկ դեպքերը՝ «Հաճախ տրվող հարցեր» էջում։', '') WHERE instr(answer, ' Երկրորդ պսակի բացառիկ դեպքերը՝ «Հաճախ տրվող հարցեր» էջում։') > 0;
UPDATE content_edits SET value = replace(value, ' Երկրորդ պսակի բացառիկ դեպքերը՝ «Հաճախ տրվող հարցեր» էջում։', '') WHERE instr(value, ' Երկրորդ պսակի բացառիկ դեպքերը՝ «Հաճախ տրվող հարցեր» էջում։') > 0;

-- Դրոշմ. ճակատը երկու անգամ էր (կետ 19)
UPDATE guides SET body_json = replace(body_json, '\n- ճակատը՝ մտքի արթնության համար,', '') WHERE instr(body_json, '\n- ճակատը՝ մտքի արթնության համար,') > 0;
UPDATE guides SET summary = replace(summary, '\n- ճակատը՝ մտքի արթնության համար,', '') WHERE instr(summary, '\n- ճակատը՝ մտքի արթնության համար,') > 0;
UPDATE guide_questions SET answer = replace(answer, '\n- ճակատը՝ մտքի արթնության համար,', '') WHERE instr(answer, '\n- ճակատը՝ մտքի արթնության համար,') > 0;
UPDATE content_edits SET value = replace(value, '\n- ճակատը՝ մտքի արթնության համար,', '') WHERE instr(value, '\n- ճակատը՝ մտքի արթնության համար,') > 0;

-- Հաղորդություն. ծոմի կանոնը՝ բառացի հաճախ տրվող հարցի հաստատված պատասխանից, և հղումը դեպի «Պատարագ և ժամերգություններ» (կետեր 4, 16)
UPDATE guides SET body_json = json_set(replace(body_json, 'Գործնական կանոնները (պահք Հաղորդությունից առաջ և այլն)՝ «Վարք եկեղեցում» → «Պատարագ և Հաղորդություն»։', 'Սուրբ Հաղորդությունից առաջ պարտադիր է ծոմ պահել՝ նախորդ օրվա երեկոյից (կիրակի Պատարագի համար՝ շաբաթ երեկոյան ժամը 6-ից հետո) ոչինչ չուտելով. ջուր խմել կարելի է։ Ծոմից ազատված են հղի կանայք և այն հիվանդները, որոնց հիվանդությունը պահանջում է ուտել և դեղ ընդունել (օրինակ՝ շաքարախտ, ստամոքսի հիվանդություններ)։ Մինչև 12 տարեկան երեխաները պահում են, եթե կարողանում են, իսկ եթե ոչ՝ ներելի է։'), '$.blocks', json((
  SELECT json_group_array(json(CASE json_extract(value, '$.id') WHEN 'communion' THEN json_set(value, '$.links', json('[{"title":"Պատարագ և ժամերգություններ","url":"/church/section/liturgy"}]')) ELSE value END))
  FROM json_each(replace(body_json, 'Գործնական կանոնները (պահք Հաղորդությունից առաջ և այլն)՝ «Վարք եկեղեցում» → «Պատարագ և Հաղորդություն»։', 'Սուրբ Հաղորդությունից առաջ պարտադիր է ծոմ պահել՝ նախորդ օրվա երեկոյից (կիրակի Պատարագի համար՝ շաբաթ երեկոյան ժամը 6-ից հետո) ոչինչ չուտելով. ջուր խմել կարելի է։ Ծոմից ազատված են հղի կանայք և այն հիվանդները, որոնց հիվանդությունը պահանջում է ուտել և դեղ ընդունել (օրինակ՝ շաքարախտ, ստամոքսի հիվանդություններ)։ Մինչև 12 տարեկան երեխաները պահում են, եթե կարողանում են, իսկ եթե ոչ՝ ներելի է։'), '$.blocks')
))) WHERE slug = 'sacraments' AND instr(body_json, 'Գործնական կանոնները (պահք Հաղորդությունից առաջ և այլն)՝ «Վարք եկեղեցում» → «Պատարագ և Հաղորդություն»։') > 0;

-- Ապաշխարություն. վերնագրի փակագծում մեծատառ, ինչպես մյուս խորհուրդների անունները (կետ 18)
UPDATE guides SET body_json = replace(body_json, '"Ապաշխարություն (խոստովանություն)"', '"Ապաշխարություն (Խոստովանություն)"') WHERE slug = 'sacraments';

-- «1։» → «1.», ինչպես մյուս համարակալված ցուցակները (կետ 18)
UPDATE guides SET body_json = replace(body_json, '\n1։ Կատարվի Սուրբ', '\n1. Կատարվի Սուրբ') WHERE slug = 'sacraments';
UPDATE guides SET body_json = replace(body_json, '\n2։ Խնդրողը ունենա', '\n2. Խնդրողը ունենա') WHERE slug = 'sacraments';
UPDATE guides SET body_json = replace(body_json, '\n3։ Կարդացվեն Սուրբ', '\n3. Կարդացվեն Սուրբ') WHERE slug = 'sacraments';
UPDATE guides SET body_json = replace(body_json, '\n4։ Կատարվի Եկեղեցու', '\n4. Կատարվի Եկեղեցու') WHERE slug = 'sacraments';
UPDATE guides SET body_json = replace(body_json, '\n5։ Գործածվեն առաքելական', '\n5. Գործածվեն առաքելական') WHERE slug = 'sacraments';

-- Երկու տարբեր կետ էր գրված («․» U+2024 և «.»), աչքի համար գրեթե նույնն են. ամենուր՝ սովորականը (կետ 18)
UPDATE guides SET body_json = replace(body_json, char(8228), '.') WHERE instr(body_json, char(8228)) > 0;
UPDATE guides SET summary = replace(summary, char(8228), '.') WHERE instr(summary, char(8228)) > 0;
UPDATE guides SET description = replace(description, char(8228), '.') WHERE instr(description, char(8228)) > 0;
UPDATE guide_questions SET question = replace(question, char(8228), '.') WHERE instr(question, char(8228)) > 0;
UPDATE guide_questions SET answer = replace(answer, char(8228), '.') WHERE instr(answer, char(8228)) > 0;
UPDATE content_edits SET value = replace(value, char(8228), '.') WHERE instr(value, char(8228)) > 0 AND (key LIKE 'section:%' OR key LIKE 'situation:%' OR key LIKE 'etiquette:%');

-- Երկար մասերի ենթավերնագրերը («### »). տեքստը նույնն է, ոչ մի բառ չի կրճատված (կետ 23)
UPDATE guides SET body_json = replace(body_json, '\nՄաշտոցում գրված է, որ քահանաների', '\n### Ձեռք դնելու աղոթքը\nՄաշտոցում գրված է, որ քահանաների') WHERE slug = 'sacraments' AND instr(body_json, '\n### Ձեռք դնելու աղոթքը\nՄաշտոցում գրված է, որ քահանաների') = 0;
UPDATE guides SET body_json = replace(body_json, '\nԿարգի նպատակն աղոթքում', '\n### Կարգի նպատակը\nԿարգի նպատակն աղոթքում') WHERE slug = 'sacraments' AND instr(body_json, '\n### Կարգի նպատակը\nԿարգի նպատակն աղոթքում') = 0;
UPDATE guides SET body_json = replace(body_json, '\nՀիվանդը խոստովանում և զղջում է', '\n### Հիվանդի խոստովանությունը և հավատը\nՀիվանդը խոստովանում և զղջում է') WHERE slug = 'sacraments' AND instr(body_json, '\n### Հիվանդի խոստովանությունը և հավատը\nՀիվանդը խոստովանում և զղջում է') = 0;
UPDATE guides SET body_json = replace(body_json, '\nՎարքով հոգևորականը պետք է', '\n### Վարքով\nՎարքով հոգևորականը պետք է') WHERE slug = 'sacraments' AND instr(body_json, '\n### Վարքով\nՎարքով հոգևորականը պետք է') = 0;
UPDATE guides SET body_json = replace(body_json, '\nԳործով հոգևորականը նախ', '\n### Գործով\nԳործով հոգևորականը նախ') WHERE slug = 'sacraments' AND instr(body_json, '\n### Գործով\nԳործով հոգևորականը նախ') = 0;
UPDATE guides SET body_json = replace(body_json, '\nԽոսքով հոգևորականը պետք է', '\n### Խոսքով\nԽոսքով հոգևորականը պետք է') WHERE slug = 'sacraments' AND instr(body_json, '\n### Խոսքով\nԽոսքով հոգևորականը պետք է') = 0;
UPDATE guides SET body_json = replace(body_json, '\nՀոգևորականը պետք է նաև իր կարգակիցների', '\n### Կարգակիցների մեջ\nՀոգևորականը պետք է նաև իր կարգակիցների') WHERE slug = 'sacraments' AND instr(body_json, '\n### Կարգակիցների մեջ\nՀոգևորականը պետք է նաև իր կարգակիցների') = 0;
UPDATE guides SET body_json = replace(body_json, '\nՁեռք դնելը այն արտաքին միջոցն', '\n### Ձեռք դնելը\nՁեռք դնելը այն արտաքին միջոցն') WHERE slug = 'sacraments' AND instr(body_json, '\n### Ձեռք դնելը\nՁեռք դնելը այն արտաքին միջոցն') = 0;
UPDATE guides SET body_json = replace(body_json, '\nՍուրբ Հոգու իջնելու լրիվ', '\n### Օծումը\nՍուրբ Հոգու իջնելու լրիվ') WHERE slug = 'sacraments' AND instr(body_json, '\n### Օծումը\nՍուրբ Հոգու իջնելու լրիվ') = 0;
UPDATE guides SET body_json = replace(body_json, '\nՁեռնադրության սկզբում Եկեղեցին', '\n### Եկեղեցու խնդրանքը\nՁեռնադրության սկզբում Եկեղեցին') WHERE slug = 'sacraments' AND instr(body_json, '\n### Եկեղեցու խնդրանքը\nՁեռնադրության սկզբում Եկեղեցին') = 0;
UPDATE guides SET body_json = replace(body_json, '\nՁեռնադրությունը կատարում են Կաթողիկոսը', '\n### Ո՞վ է ձեռնադրում\nՁեռնադրությունը կատարում են Կաթողիկոսը') WHERE slug = 'sacraments' AND instr(body_json, '\n### Ո՞վ է ձեռնադրում\nՁեռնադրությունը կատարում են Կաթողիկոսը') = 0;
UPDATE guides SET body_json = replace(body_json, '\nԲայց Քրիստոսի խոսքերից տեսնում ենք, որ կա', '\n### Կուսակրոն հոգևորականներ\nԲայց Քրիստոսի խոսքերից տեսնում ենք, որ կա') WHERE slug = 'sacraments' AND instr(body_json, '\n### Կուսակրոն հոգևորականներ\nԲայց Քրիստոսի խոսքերից տեսնում ենք, որ կա') = 0;
UPDATE guides SET body_json = replace(body_json, '\nԱյս կարգի հիմքը Հայ Եկեղեցում', '\n### Կարգի հիմքը Հայ Եկեղեցում\nԱյս կարգի հիմքը Հայ Եկեղեցում') WHERE slug = 'sacraments' AND instr(body_json, '\n### Կարգի հիմքը Հայ Եկեղեցում\nԱյս կարգի հիմքը Հայ Եկեղեցում') = 0;
UPDATE guides SET body_json = replace(body_json, '\nԿուսակրոնությունն ինքնին', '\n### Կուսակրոնության նպատակը\nԿուսակրոնությունն ինքնին') WHERE slug = 'sacraments' AND instr(body_json, '\n### Կուսակրոնության նպատակը\nԿուսակրոնությունն ինքնին') = 0;
UPDATE guides SET body_json = replace(body_json, '\nԱյստեղ նկարագրվում է նաև Կաթողիկոսի', '\n### Կաթողիկոսի և առաջնորդի իշխանությունը\nԱյստեղ նկարագրվում է նաև Կաթողիկոսի') WHERE slug = 'sacraments' AND instr(body_json, '\n### Կաթողիկոսի և առաջնորդի իշխանությունը\nԱյստեղ նկարագրվում է նաև Կաթողիկոսի') = 0;
UPDATE guides SET body_json = replace(body_json, '\n1. Առողջություն (կարգին ծառայելու ունակություն) և չափահասություն, որ իր', '\n### 1. Առողջություն և չափահասություն\nԱռողջություն (կարգին ծառայելու ունակություն) և չափահասություն, որ իր') WHERE slug = 'sacraments' AND instr(body_json, '\n### 1. Առողջություն և չափահասություն\nԱռողջություն (կարգին ծառայելու ունակություն) և չափահասություն, որ իր') = 0;
UPDATE guides SET body_json = replace(body_json, '\n2. Մտավոր և բարոյական պատրաստություն։ Առանց ժամանակին', '\n### 2. Մտավոր և բարոյական պատրաստություն\nԱռանց ժամանակին') WHERE slug = 'sacraments' AND instr(body_json, '\n### 2. Մտավոր և բարոյական պատրաստություն\nԱռանց ժամանակին') = 0;
UPDATE guides SET body_json = replace(body_json, '\n3. Աստվածային կոչում։ «Ոչ թե նա է', '\n### 3. Աստվածային կոչում\n«Ոչ թե նա է') WHERE slug = 'sacraments' AND instr(body_json, '\n### 3. Աստվածային կոչում\n«Ոչ թե նա է') = 0;
UPDATE guides SET body_json = replace(body_json, '\n4. Ժողովրդի ընտրությունը։ Երբ կոչումը', '\n### 4. Ժողովրդի ընտրությունը\nԵրբ կոչումը') WHERE slug = 'sacraments' AND instr(body_json, '\n### 4. Ժողովրդի ընտրությունը\nԵրբ կոչումը') = 0;
UPDATE guides SET body_json = replace(body_json, '\n5. Ուղիղ հավատ։ Ընծայացուն պետք է հոգով', '\n### 5. Ուղիղ հավատ\nԸնծայացուն պետք է հոգով') WHERE slug = 'sacraments' AND instr(body_json, '\n### 5. Ուղիղ հավատ\nԸնծայացուն պետք է հոգով') = 0;
UPDATE guides SET body_json = replace(body_json, '\n6. Նվիրում Աստծո գործին։ Նրա սկզբունքը', '\n### 6. Նվիրում Աստծո գործին\nՆրա սկզբունքը') WHERE slug = 'sacraments' AND instr(body_json, '\n### 6. Նվիրում Աստծո գործին\nՆրա սկզբունքը') = 0;
UPDATE guides SET body_json = replace(body_json, '\n7. Հավատ, որ շնորհն աստվածային է։ Միայն այս պայմաններին', '\n### 7. Հավատ, որ շնորհն աստվածային է\nՄիայն այս պայմաններին') WHERE slug = 'sacraments' AND instr(body_json, '\n### 7. Հավատ, որ շնորհն աստվածային է\nՄիայն այս պայմաններին') = 0;

-- Ինչ է անում այս ֆայլը. կիրառում է տիրոջ 2026-12-26-ի որոշումները (docs/content/church-decisions-2026-12-26.md) խորհուրդների էջերում։
-- Կիրառվում է D1-ում deploy-ի ժամանակ (wrangler d1 migrations)։
