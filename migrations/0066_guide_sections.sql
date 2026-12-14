-- «Կարգեր և վարքեր». ենթավերնագրեր և հերթականություն (տիրոջ որոշում, 2026-11-29). ստեղծված է scripts/guides-seed/update-3.ts-ով։
ALTER TABLE guides ADD COLUMN section TEXT NOT NULL DEFAULT 'church';
UPDATE guides SET section = 'rites', sort = 10 WHERE slug = 'sacraments';
UPDATE guides SET section = 'rites', sort = 20 WHERE slug = 'rites';
UPDATE guides SET section = 'rites', sort = 30 WHERE slug = 'remembrance';
UPDATE guides SET section = 'rites', sort = 40 WHERE slug = 'hours';
UPDATE guides SET section = 'year', sort = 10 WHERE slug = 'feasts';
UPDATE guides SET section = 'year', sort = 20 WHERE slug = 'calendar';
UPDATE guides SET section = 'year', sort = 30 WHERE slug = 'fasting';
UPDATE guides SET section = 'church', sort = 10 WHERE slug = 'structure';
UPDATE guides SET section = 'church', sort = 20 WHERE slug = 'symbols';
UPDATE guides SET section = 'church', sort = 30 WHERE slug = 'clergy';
UPDATE guides SET section = 'church', sort = 40 WHERE slug = 'creed';
UPDATE guides SET section = 'conduct', sort = 10 WHERE slug = 'etiquette';
UPDATE guides SET section = 'conduct', sort = 20 WHERE slug = 'when';
UPDATE guides SET section = 'questions', sort = 10 WHERE slug = 'questions';
UPDATE guides SET status = 'draft' WHERE slug IN ('patarag', 'hymns', 'liturgy');
DELETE FROM guides WHERE slug = 'books';
UPDATE guides SET title = '7 խորհուրդներ' WHERE slug = 'sacraments';
UPDATE guides SET title = 'Օրհնության կարգեր', description = 'Ջրօրհնեք, խաղողօրհնեք, մատաղ' WHERE slug = 'rites';
UPDATE guides SET title = 'Եկեղեցական սպասք', description = 'Խաչ, սկիհ, բուրվառ, քշոց, մյուռոնաթափ, աշտանակ',
    summary = 'Եկեղեցում ամեն առարկա ունի իր իմաստը։ Ծիսական սպասքը օրհնվում է հատուկ արարողությամբ և, իբրև սրբություն, երբեք չի գործածվում այլ նպատակով։',
    sources_json = '["Զորավոր Սուրբ Աստվածածին եկեղեցի, surbzoravor.am, «Եկեղեցական սպասք»"]',
    body_json = json_set(body_json, '$.blocks', (SELECT json_group_array(json(value)) FROM json_each(guides.body_json, '$.blocks')
      WHERE json_extract(value, '$.id') NOT IN ('shapik', 'urar', 'goti', 'shurjar', 'saghavart', 'khuyr', 'lanjakhach', 'veghar'))) WHERE slug = 'symbols';
UPDATE guides SET status = 'review', title = 'Հոգևորականության աստիճաններ', description = 'Դպիր, սարկավագ, քահանա, վարդապետ, եպիսկոպոս, Կաթողիկոս',
    summary = 'Հայ Եկեղեցու նվիրապետությունը ունի ինը աստիճան. դռնապանից մինչև կաթողիկոս։ Առաջին հինգը փոքր աստիճաններ են, վերջին երեքը (սարկավագ, քահանա, եպիսկոպոս)՝ մեծ։ Ամեն մեկը ստացվում է ձեռնադրությամբ։',
    sources_json = '["Զորավոր Սուրբ Աստվածածին եկեղեցի, surbzoravor.am, «Ձեռնադրություն»"]',
    body_json = '{"blocks":[{"id":"dpir","title":"Դպիրներ (փոքր աստիճաններ)","text":"Դռնապան, ընթերցող, երդմնեցուցիչ, ջահընկալ և կիսասարկավագ։ Այսօր դրանք ամփոփված են դպրության մեջ. դպիրները պատանիներ և երիտասարդներ են, որոնք շարական են երգում, գիրք կարդում, խնկարկում։\n- Դռնապանը բացում և փակում էր եկեղեցու դուռը\n- Ընթերցողը կարդում է Հին Կտակարանը և Առաքելական թղթերը\n- Ջահընկալը վառում է մոմերն ու կանթեղները, պատրաստում նշխարն ու գինին\n- Կիսասարկավագը սարկավագի օգնականն է"},{"id":"sarkavag","title":"Սարկավագ","text":"Սպասավորում է եպիսկոպոսին և քահանային. Պատարագին կարդում է Ավետարանը, Սուրբ Խորհուրդը բերում է պատարագչին։ Սուրբ Սեղանի գլխավոր սպասավորն է։ Սարկավագը ունի միայն ձեռնադրություն, իսկ նրանից վեր աստիճանները՝ նաև օծում։"},{"id":"kahana","title":"Քահանա","text":"Կատարում է խորհուրդները (բացի ձեռնադրությունից). քարոզում, մկրտում, դրոշմում, խոստովանեցնում, պատարագում, պսակում, այցելում հիվանդներին։ Ամուսնացած քահանան ծխի հովիվն է։\nԿուսակրոն քահանաները կոչվում են աբեղաներ. նրանք ուխտում են չամուսնանալ և կրում են վեղար՝ ի նշան աշխարհից հրաժարման։","why":"Դիմում են՝ «Օրհնեցե՛ք, Տե՛ր հայր» կամ «Օրհնյա՛, Տե՛ր»։"},{"id":"vardapet","title":"Վարդապետ","text":"Վարդապետությունը առանձին աստիճան չէ, այլ ուսուցանելու և քարոզելու իշխանություն, որ տրվում է կուսակրոն քահանային։ Ունի 14 աստիճան. առաջին չորսը մասնավոր վարդապետի են, մնացածը՝ ծայրագույն վարդապետի։","why":"Դիմում են՝ «Աստված օգնական, Հա՛յր Սուրբ»։"},{"id":"yepiskopos","title":"Եպիսկոպոս","text":"Եկեղեցու տեսուչն է, թեմի առաջնորդն ու կառավարիչը։ Միայն եպիսկոպոսն է կատարում ձեռնադրություն և եկեղեցու օծում։ Մյուռոն օրհնել չի կարող. դա վերապահված է Կաթողիկոսին։","why":"Դիմում են՝ «Աստված օգնական, Սրբազա՛ն Հայր»։"},{"id":"arkepiskopos","title":"Արքեպիսկոպոս և պատրիարք","text":"Ձեռնադրությամբ և օծումով եպիսկոպոսներ են, բայց ունեն այլ վարչական պարտականություններ։ «Արք» նշանակում է մեծ, պատվական. տիտղոսը տալիս է Կաթողիկոսը վաստակավոր եպիսկոպոսներին։ Պատրիարքներ են Կոստանդնուպոլսի և Երուսաղեմի հայոց աթոռների առաջնորդները։"},{"id":"katoghikos","title":"Կաթողիկոս","text":"Կոչվում է նաև Եպիսկոպոսապետ, Քահանայապետ, Ընդհանրական Հայրապետ։ Հայ Եկեղեցու դավանության, ծեսի և կանոնների պահապանն է, օրհնում է մյուռոնը, ձեռնադրում եպիսկոպոսներ։ Ամենայն Հայոց Կաթողիկոսը համայն հայության հովվապետն է։ Կաթողիկոսին օծում են տասներկու եպիսկոպոսներ։","why":"Դիմում են՝ «Աստված օգնական, Վեհափա՛ռ Տեր»։"}],"faq":[]}' WHERE slug = 'clergy';
UPDATE guides SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now');
