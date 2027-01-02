-- 0167. Նշանավոր վանքեր և եկեղեցիներ. 13 նոր սրբավայր, 9 անվան ճշտում, տեքստ և լուսանկարներ (տիրոջ խնդրանքով, 2027-01-02)։
-- Աղբյուրը՝ հայերեն Վիքիպեդիայի հոդվածները։ Լուսանկարները՝ Wikimedia Commons, ազատ լիցենզիայով, հեղինակները՝ ամեն տեքստի վերջում։
-- Նկարների ֆայլերը R2 է դնում scripts/place-photos.py-ը (.github/workflows/place-photos.yml)։ Լրացված տեքստը չի փոխվում։
-- Չի գրված. բացման ժամեր, ժամերգություններ և Պատարագ (պաշտոնական ժամացույց ոչ մի աղբյուրում չկա), այն, ինչում հոդվածն ինքն իրեն
-- հակասում է (Ավանի գմբեթների թիվը, Հովհանավանքի հին եկեղեցու դարը, Սաղմոսավանքի գավթի տարին, Սրվեղի դարը)։
-- Ախթալա. էջի կետը վանքի գլխավոր եկեղեցին է. Գուգարաց թեմի կայքում և Վիքիպեդիայում այն Սուրբ Աստվածածինն է, ոչ թե Սուրբ Գևորգ։

INSERT OR IGNORE INTO places (id, name, kind, latitude, longitude, region, active, published, wikidata) VALUES
  ('saghmosavank', 'Սաղմոսավանք', 'monastery', 40.380536, 44.396672, 'Արագածոտնի մարզ, Սաղմոսավան', 'yes', 1, 'Q2984721'),
  ('goshavank', 'Գոշավանք', 'monastery', 40.73, 44.9975, 'Տավուշի մարզ, Գոշ', 'yes', 1, 'Q429012'),
  ('avani-katoghike', 'Ավանի Սուրբ Կաթողիկե Ծիրանավոր եկեղեցի', 'church', 40.215, 44.572, 'Երևան, Ավան', 'yes', 1, 'Q42796543'),
  ('surb-hovhannes-voskevaz', 'Սուրբ Հովհաննես եկեղեցի', 'church', 40.2758, 44.2972, 'Արագածոտնի մարզ, Ոսկեվազ', 'yes', 1, 'Q280745'),
  ('surb-astvatsatsin-karbi', 'Սուրբ Աստվածածին եկեղեցի', 'church', 40.332, 44.3765, 'Արագածոտնի մարզ, Կարբի', 'yes', 1, 'Q7645488'),
  ('astvatsynkal-vank', 'Աստվածընկալ վանք', 'monastery', 40.463, 44.4437, 'Արագածոտնի մարզ, Հարթավան', 'yes', 1, 'Q13052097'),
  ('mshkavank', 'Մշկավանք', 'monastery', 41.1643, 44.971, 'Տավուշի մարզ, Կողբ', 'yes', 1, 'Q25485569'),
  ('khorakerti-vank', 'Խորակերտի վանք', 'monastery', 41.2083, 44.5983, 'Լոռու մարզ, Ջիլիզա', 'yes', 1, 'Q3196205'),
  ('deghdzuti-vank', 'Դեղձուտի վանք', 'monastery', 41.002, 45.0291, 'Տավուշի մարզ, Աճարկուտ', 'yes', 1, 'Q13052692'),
  ('srveghi-vank', 'Սրվեղի վանք', 'monastery', 40.9744, 45.2519, 'Տավուշի մարզ, Այգեհովիտ', 'yes', 1, 'Q13054888'),
  ('surb-astvatsatsin-artik', 'Սուրբ Աստվածածին եկեղեցի', 'church', 40.6188, 43.9741, 'Շիրակի մարզ, Արթիկ', 'yes', 1, 'Q43094204'),
  ('surb-gevorg-artik', 'Սուրբ Գևորգ եկեղեցի', 'church', 40.619, 43.9747, 'Շիրակի մարզ, Արթիկ', 'yes', 1, ''),
  ('yeritsavank', 'Երիցավանք', 'monastery', 39.2649, 46.4771, 'Սյունիքի մարզ, Արծվանիկ', 'yes', 1, 'Q21436351');

-- Համալիրի մաս կազմող եկեղեցին՝ համալիրի անունով (app/utils/place-names.ts)։ Ձեռքով փոխված անունը չի փոխվում։
UPDATE places SET name = 'Հաղպատավանքի Սուրբ Նշան եկեղեցի' WHERE id = 'surb-nshan-haghpat' AND trim(name) = 'Սուրբ Նշան եկեղեցի';
UPDATE places SET name = 'Սանահինի վանքի Ամենափրկիչ եկեղեցի' WHERE id = 'amenaprkich-ekeghetsi' AND trim(name) = 'Ամենափրկիչ եկեղեցի';
UPDATE places SET name = 'Հաղարծինի Սուրբ Աստվածածին եկեղեցի' WHERE id = 'ekeghetsi-surb-astvatsatsin-teghut' AND trim(name) = 'Սուրբ Աստվածածին եկեղեցի';
UPDATE places SET name = 'Մարմաշենի Սուրբ Պետրոս եկեղեցի' WHERE id = 'surb-petros-ekeghetsi' AND trim(name) = 'Սուրբ Պետրոս եկեղեցի';
UPDATE places SET name = 'Ախթալայի վանքի Սուրբ Աստվածածին եկեղեցի' WHERE id = 'surb-gevorg-ekeghetsi' AND trim(name) = 'Սուրբ Գևորգ եկեղեցի';
UPDATE places SET name = 'Կեչառիսի Սուրբ Գրիգոր Լուսավորիչ եկեղեցի' WHERE id = 'surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor' AND trim(name) = 'Սուրբ Գրիգոր Լուսավորիչ եկեղեցի';
UPDATE places SET name = 'Ջուխտակ վանքի Սուրբ Գրիգոր եկեղեցի' WHERE id = 'surb-grigor-dilijan' AND trim(name) = 'Սուրբ Գրիգոր եկեղեցի';
UPDATE places SET name = 'Աղջոց վանքի Սուրբ Ստեփանոս եկեղեցի' WHERE id = 'surb-stepanos-elidja' AND trim(name) = 'Սուրբ Ստեփանոս եկեղեցի';
UPDATE places SET name = 'Բարձրաքաշի Սուրբ Աստվածածին եկեղեցի' WHERE id = 'surb-astvatsatsin-dsegh' AND trim(name) = 'Սուրբ Աստվածածին եկեղեցի';

UPDATE places SET
  description = 'Սաղմոսավանքը Սաղմոսավան գյուղում է, Քասախ գետի կիրճի եզրին։ Վանքի անվան հիմքում «սաղմոս» բառն է։

## Վանքի պատմությունը
Ավանդության համաձայն՝ 4-րդ դարում Սուրբ Գրիգոր Լուսավորիչն Արագածի գագաթից նկատել է այս վայրը, եկել և այստեղ եկեղեցի կառուցել։ Հետո նա հոգևորականներ է հավաքել և նրանց սաղմոսներ սովորեցրել։

Գրավոր աղբյուրներում վանքը հիշատակվում է 12-րդ դարի երկրորդ կեսից, երբ Հովհաննես Մունջ վարդապետը վերանորոգել է այն և դպրոց հիմնել։ Դպրոցը դարձել է գրչության նշանավոր կենտրոն։ Այստեղ դպրոց է հիմնել նաև պատմագիր Վարդան Արևելցին։

## Վանքի կառուցումը
- 1215 թվական. Վաչե Վաչուտյանը կնոջ՝ Մամախաթունի հետ կառուցել է գլխավոր՝ Սուրբ Սիոն եկեղեցին
- 13-րդ դար. Վաչե Վաչուտյանը կառուցել է գավիթը, հետո այն նորոգել է որդին՝ Քուրդը
- 1235 թվական. Քուրդ Վաչուտյանը կառուցել է Սուրբ Աստվածածին եկեղեցին
- 1255 թվական. Քուրդ իշխանը և կինը՝ Խորիշահը, կառուցել են գրատունը՝ իրենց վաղամեռիկ դստեր՝ Մամախաթունի հիշատակին
- 1890 թվական. նորոգություններ է արել Խրիմյան Հայրիկը
- 1998–2000 թվականներ. վանքը հիմնանորոգվել է

## Ճարտարապետությունը
Սուրբ Սիոն եկեղեցին դրսից ուղղանկյուն է, ներսից՝ խաչաձև, չորս անկյուններում երկհարկ ավանդատներով։ Գլանաձև թմբուկը պսակված է սրածայր վեղարով։ Գավիթը քառասյուն մեծ սրահ է, նրա երդիկն ավարտվում է սյունազարդ փոքր գմբեթով։

Գրատան արևելյան կողմում խորան կա, հարավային պատի մեջ՝ մատյանների համար բացված մեծ խորշեր։ Սուրբ Աստվածածին եկեղեցի կարելի է մտնել միայն գրատնից։

## Ճանապարհը
Վանքը Երևանից 37 կմ հեռու է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Soghomon Matevosyan, GeoO, Wikimedia Commons (CC BY-SA 4.0)։',
  photos_json = '["places/saghmosavank/photo-wiki-1.webp","places/saghmosavank/photo-wiki-2.webp","places/saghmosavank/photo-wiki-3.webp","places/saghmosavank/photo-wiki-4.webp","places/saghmosavank/photo-wiki-5.webp","places/saghmosavank/photo-wiki-6.webp","places/saghmosavank/photo-wiki-7.webp","places/saghmosavank/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'saghmosavank' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Գոշավանքը Գոշ գյուղի եզրին է, Գետիկ գետի աջ ափին։ Այն միջնադարի կրոնական, կրթական և մշակութային խոշոր կենտրոններից է։ Սկզբում կոչվել է Նոր Գետիկ, իսկ Մխիթար Գոշի մահից հետո՝ նրա անունով։

## Վանքի պատմությունը
1188 թվականին վանքը հիմնադրել է Մխիթար Գոշը՝ իշխան Իվանե Զաքարյանի աջակցությամբ, երկրաշարժից ավերված Գետիկ վանքի մոտակայքում, և միաբանությունը տեղափոխել այստեղ։

Վանքի դպրոցում դասավանդել են լեզուներ, քերականություն, փիլիսոփայություն, ճարտասանություն, երաժշտություն, գրչության արվեստ և նկարչություն։ Այստեղ են սովորել Վանական վարդապետը և Կիրակոս Գանձակեցին։

## Վանքի կառուցումը
- 1191–1196 թվականներ. Մխիթար Հյուսն վարպետը կառուցել է գլխավոր՝ Սուրբ Աստվածածին եկեղեցին
- 1197 թվական. Ծռազատկի օրը եկեղեցին օծվել է
- 1197–1203 թվականներ. Մխիթար Գոշը կառուցել է գավիթը
- 1237–1241 թվականներ. Գրիգոր Տղա իշխանը կառուցել է Սուրբ Գրիգոր Լուսավորիչ եկեղեցին
- 1254 թվական. կառուցվել է Սուրբ Գևորգ եկեղեցին
- 1291 թվական. գրատան վրա կառուցվել է Սուրբ Հրեշտակապետաց եկեղեցին՝ սյունազարդ զանգաշտարակով, որը չի պահպանվել
- 1957–1966 թվականներ. նորոգվել են Սուրբ Գևորգ և Սուրբ Աստվածածին եկեղեցիներն ու գավիթը
- 1972 թվական. բացվել է Գոշավանքի թանգարանը

## Ճարտարապետությունը
Սուրբ Գրիգոր Լուսավորիչ եկեղեցին փոքր է, բայց շատ հարուստ զարդարված. Կիրակոս Գանձակեցին այն անվանել է «զարմանակերտ»։ Մուտքի մոտ վարպետ Պողոսի խաչքարն է՝ ասեղնագործ նրբությամբ քանդակված, կանգնեցված 1291 թվականին։ Նրա զույգ խաչքարը 1935 թվականին տեղափոխվել է Հայաստանի պատմության թանգարան։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Soghomon Matevosyan, Armineaghayan, Pandukht, Արևիկ Ոսկանյան, Arman musikyan, Wikimedia Commons (CC BY-SA 3.0, CC BY-SA 4.0)։',
  photos_json = '["places/goshavank/photo-wiki-1.webp","places/goshavank/photo-wiki-2.webp","places/goshavank/photo-wiki-3.webp","places/goshavank/photo-wiki-4.webp","places/goshavank/photo-wiki-5.webp","places/goshavank/photo-wiki-6.webp","places/goshavank/photo-wiki-7.webp","places/goshavank/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'goshavank' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Նշան եկեղեցին Հաղպատավանքի գլխավոր եկեղեցին է։ Վանքը Հաղպատ գյուղի կենտրոնական մասում է, բարձր սարահարթի վրա, և Սանահինի վանքի հետ ընդգրկված է ՅՈՒՆԵՍԿՕ-ի համաշխարհային ժառանգության ցանկում։

## Վանքի պատմությունը
Հաղպատը միջնադարյան Հայաստանի հոգևոր, մշակութային և ուսումնական խոշոր կենտրոն էր։ Այստեղ են ուսանել կամ դասավանդել Հովհաննես Սարկավագ Իմաստասերը, Սամուել Անեցին, Դավիթ Քոբայրեցին և Վարդան Արևելցին։ Այստեղ գրված և ծաղկված ձեռագրերից ամենանշանավորը «Հաղպատի Ավետարանն» է, որը պահվում է Մատենադարանում։

1778 թվականից Սուրբ Նշան եկեղեցու լուսարարն է եղել Սայաթ-Նովան՝ Տեր-Ստեփանոս անունով։

1989 թվականին վանքը վերադարձվել է Մայր Աթոռ Սուրբ Էջմիածնին։

## Վանքի կառուցումը
- 976–991 թվականներ. Աշոտ Գ Բագրատունի թագավորը և Խոսրովանույշ թագուհին կառուցել են Սուրբ Նշան եկեղեցին՝ իրենց որդիներ Կյուրիկեի և Սմբատի արևշատության համար
- 1005 թվական. կառուցվել է Սուրբ Գրիգոր եկեղեցին
- 11-րդ դար. կառուցվել է գրատունը, որի փայտե ծածկը հետագայում փոխարինվել է քարով
- 1185 թվական. Կյուրիկե Գ թագավորի դուստր Մարիամը կառուցել է սրահ-տապանատունը, որը 13-րդ դարի սկզբին վերակառուցվել և դարձել է գավիթ
- 13-րդ դար. Համազասպ վանահոր օրոք կառուցվել են նոր, ընդարձակ գավիթը, զանգակատունը և պարսպի արևելյան մուտքը
- 13-րդ դարի երկրորդ կես. կանգնեցվել է «Ամենափրկիչ» նշանավոր խաչքարը

## Ճարտարապետությունը
Սուրբ Նշան եկեղեցին դրսից ուղղանկյուն է, ներսից՝ խաչաձև, անկյուններում երկհարկ ավանդատներով։ Ներսի միասնական տարածքը պսակում է լայն ու բարձր գմբեթը։ Արևելյան, հարավային և հյուսիսային ճակատներն ունեն երկուական եռանկյունաձև խորշ։ Արևելյան ճակատի վերևում քանդակված են Սմբատ և Գուրգեն (Կյուրիկե) թագավորները՝ եկեղեցու մանրակերտը ձեռքերին։ Որմնանկարներից միայն հետքեր են պահպանվել։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Marcin Konsek, DAVID HOLT from London, England, Tiia Monto, Wikimedia Commons (CC BY-SA 2.0, CC BY-SA 3.0, CC BY-SA 4.0)։',
  photos_json = '["places/surb-nshan-haghpat/photo-wiki-1.webp","places/surb-nshan-haghpat/photo-wiki-2.webp","places/surb-nshan-haghpat/photo-wiki-3.webp","places/surb-nshan-haghpat/photo-wiki-4.webp","places/surb-nshan-haghpat/photo-wiki-5.webp","places/surb-nshan-haghpat/photo-wiki-6.webp","places/surb-nshan-haghpat/photo-wiki-7.webp","places/surb-nshan-haghpat/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-nshan-haghpat' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Ամենափրկիչ եկեղեցին Սանահինի վանքի գլխավոր և ամենամեծ շինությունն է։ Վանքն Ալավերդի քաղաքի Սանահին թաղամասում է, Դեբեդ գետի աջ կողմի բարձր սարավանդի վրա, և Հաղպատի վանքի հետ ընդգրկված է ՅՈՒՆԵՍԿՕ-ի համաշխարհային ժառանգության ցանկում։

## Վանքի պատմությունը
Վանքն ունեցել է բարձր կարգի հոգևոր դպրոց և հարուստ գրադարան։ Դպրոցում դասավանդել են աստվածաբանություն, փիլիսոփայություն, հռետորական արվեստ, երաժշտություն, բժշկություն և տոմարագիտություն։ Ըստ ավանդության՝ այստեղ դասավանդել է նաև Գրիգոր Մագիստրոս Պահլավունին, և երկու եկեղեցիների միջև կառուցված սրահը նրա անունով կոչվել է «Մագիստրոսի ճեմարան»։

1998 թվականին վանքը հանձնվել է Մայր Աթոռ Սուրբ Էջմիածնին։

## Վանքի կառուցումը
- 10-րդ դարի 30–40-ական թվականներ. կառուցվել է Սուրբ Աստվածածին եկեղեցին՝ վանքի ամենահին շինությունը
- 966 թվական. Աշոտ Գ Ողորմած թագավորը և Խոսրովանույշ թագուհին կառուցել են Սուրբ Ամենափրկիչ եկեղեցին
- 11-րդ դար. Դիոսկորոս վանահոր օրոք կառուցվել են գրատունը և Սուրբ Գրիգոր մատուռը
- 1181 թվական. եկեղեցին հիմնովին նորոգվել է. վերաշարվել են հարավային պատը և գմբեթը
- 1211 թվական. Վաչե Վաչուտյան իշխանի պատվերով կառուցվել է Սուրբ Աստվածածին եկեղեցու գավիթը
- 1652 թվական. վանքը նորոգվել է Սարգիս արքեպիսկոպոս Արղությանի օրոք

## Ճարտարապետությունը
Վանքը կառուցված է բաց մոխրագույն սրբատաշ բազալտից, տանիքները նույնպես քարից են։ Սուրբ Ամենափրկիչ եկեղեցու արևելյան ճակատը զարդարված է նուրբ որմնասյուների վրա հենված կամարներով։ Ճակատի վերևում քանդակված են Կյուրիկեն և Սմբատը՝ եկեղեցու մանրակերտը ձեռքերին։ Այս քանդակը նախօրինակ է դարձել հետագա նման քանդակների համար, այդ թվում՝ Հաղպատում։

Եկեղեցու գավիթը քառասյուն մեծ դահլիճ է, սյուների խարիսխներն ու խոյակները զարդարված են հյուսածո նախշերով և կենդանիների գլուխների քանդակներով։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Soghomon Matevosyan, Wikimedia Commons (CC BY-SA 4.0)։',
  photos_json = '["places/amenaprkich-ekeghetsi/photo-wiki-1.webp","places/amenaprkich-ekeghetsi/photo-wiki-2.webp","places/amenaprkich-ekeghetsi/photo-wiki-3.webp","places/amenaprkich-ekeghetsi/photo-wiki-4.webp","places/amenaprkich-ekeghetsi/photo-wiki-5.webp","places/amenaprkich-ekeghetsi/photo-wiki-6.webp","places/amenaprkich-ekeghetsi/photo-wiki-7.webp","places/amenaprkich-ekeghetsi/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'amenaprkich-ekeghetsi' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Աստվածածին եկեղեցին Հաղարծինի վանքի գլխավոր եկեղեցին է։ Վանքը գործող է։

## Վանքի պատմությունը
Ըստ ավանդույթի՝ վանքի օծման ժամանակ գլխավոր եկեղեցու գմբեթի վրա արծիվ է ճախրել, և վանքը կոչվել է Հաղարծին՝ խաղացող արծվի վանք («հաղ»՝ խաղ, «արծին»՝ արծիվ)։

Վանքը ծաղկել է 12-րդ դարի վերջին և 13-րդ դարի սկզբին՝ Խաչատուր Տարոնացու առաջնորդության ժամանակ։ 13-րդ դարում այն հիշատակվում է առաջատար մշակութային կենտրոնների շարքում։

## Վանքի կառուցումը
- մոտ 10-րդ դար. Սուրբ Գրիգոր եկեղեցին՝ վանքի ամենահինը
- 12-րդ դարի վերջ. Սուրբ Գրիգոր եկեղեցու քառասյուն գավիթը
- 1244 թվական. Սուրբ Ստեփանոս եկեղեցին՝ կապտավուն բազալտից
- 1248 թվական. սեղանատունը, ճարտարապետը՝ Մինաս
- 1281 թվական. Սուրբ Աստվածածին եկեղեցին՝ ըստ հարավային մուտքի արձանագրության։ Ենթադրվում է, որ այդ թվականին ավելի հին եկեղեցին վերականգնվել է

## Ճարտարապետությունը
Սուրբ Աստվածածին եկեղեցին գմբեթավոր դահլիճ է։ Բարձր, բոլորակ թմբուկը շրջապատված է դեկորատիվ կամարներով։ Արևելյան ճակատին բարձրաքանդակ է՝ եկեղեցու մանրակերտով։

Սեղանատունը միջնադարյան հայկական ճարտարապետության լավագույն նմուշներից է. նրա նմանը Հայաստանում միայն Հաղպատում կա։ Հաղարծինում գտնված բրոնզե մեծ կաթսան (1232 թվական) Հայաստանի պատմության թանգարանում է։

## Ճանապարհը
Վանքը Դիլիջան քաղաքից 18 կմ հեռու է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Soghomon Matevosyan, Armineaghayan, GRANDE PUFFO VCO, Wikimedia Commons (CC BY-SA 4.0)։',
  photos_json = '["places/ekeghetsi-surb-astvatsatsin-teghut/photo-wiki-1.webp","places/ekeghetsi-surb-astvatsatsin-teghut/photo-wiki-2.webp","places/ekeghetsi-surb-astvatsatsin-teghut/photo-wiki-3.webp","places/ekeghetsi-surb-astvatsatsin-teghut/photo-wiki-4.webp","places/ekeghetsi-surb-astvatsatsin-teghut/photo-wiki-5.webp","places/ekeghetsi-surb-astvatsatsin-teghut/photo-wiki-6.webp","places/ekeghetsi-surb-astvatsatsin-teghut/photo-wiki-7.webp","places/ekeghetsi-surb-astvatsatsin-teghut/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'ekeghetsi-surb-astvatsatsin-teghut' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Հովհանավանքը Օհանավան գյուղում է, Քասախ գետի կիրճի աջ եզրին։ Վանքը նվիրված է Սուրբ Հովհաննես Մկրտչին։

## Վանքի պատմությունը
Ավանդությունը վանքի հիմնադրումը վերագրում է Սուրբ Գրիգոր Լուսավորչին։ Ամենահին շինությունը Սուրբ Կարապետ միանավ եկեղեցին է. նրա փայտե ծածկը 6-րդ դարում փոխարինվել է քարով։

Հովհանավանքը գրչության նշանավոր կենտրոն էր և ունեցել է հարուստ մատենադարան։ 17-րդ դարում այստեղ է ապրել պատմիչ Զաքարիա սարկավագ Քանաքեռցին, որը գրել է վանքի պատմությունը։

## Վանքի կառուցումը
- 1216–1221 թվականներ. Վաչե Վաչուտյան իշխանը կնոջ՝ Մամախաթունի հետ կառուցել է գլխավոր եկեղեցին
- 1250 թվական. Վաչեի որդի Քուրդը ավարտել է գավթի կառուցումը
- 1652–1734 թվականներ. վերանորոգվել է Սուրբ Կարապետ եկեղեցին
- 1918 թվական. երկրաշարժից փլվել են գլխավոր եկեղեցու արևմտյան պատը և գմբեթը
- 1980–1990-ական թվականներ. գմբեթն ու վեղարը վերականգնվել են

## Ճարտարապետությունը
Գլխավոր եկեղեցին ներսից խաչաձև է, չորս անկյուններում երկհարկ ավանդատներով։ Արևելյան պատը կարծես կիրճի շարունակությունն է։ Արևմտյան դռան վերևում քանդակված է իմաստուն և հիմար կույսերի առակը (Մատթեոս 25:1-13)։

Գավիթը քառասյուն է, նրա կենտրոնական մասը պսակված է սյունազարդ գմբեթիկով։ Վանքի պատերին փորագրված է մոտ 100 արձանագրություն։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Emma YSU, Soghomon Matevosyan, Beko, Wikimedia Commons (CC BY-SA 4.0)։',
  photos_json = '["places/hovhanavank/photo-wiki-1.webp","places/hovhanavank/photo-wiki-2.webp","places/hovhanavank/photo-wiki-3.webp","places/hovhanavank/photo-wiki-4.webp","places/hovhanavank/photo-wiki-5.webp","places/hovhanavank/photo-wiki-6.webp","places/hovhanavank/photo-wiki-7.webp","places/hovhanavank/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'hovhanavank' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Եկեղեցին Մարմաշենի վանքում է՝ Մարմաշեն գյուղից մոտ 2 կմ հյուսիս-արևմուտք, Ախուրյան գետի ձախ ափին։

## Վանքի պատմությունը
Մարմաշենը Վահրամ Պահլավունի սպարապետի տոհմի հանգստարանն էր։ Այստեղ են նրա և նրա սերունդների գերեզմանները։

Վանքն ունեցել է երկու մաս՝ Վերին և Մեծ։ Մեծ վանքը պարսպապատ էր, ներսում՝ չորս եկեղեցի, գավիթ, զանգակատուն և գերեզմանոց։

1064 թվականին Մարմաշենն ավերել են սելջուկները։ 1225 թվականին այն վերանորոգել են Վահրամ Պահլավունու թոռները՝ Գրիգոր արքեպիսկոպոսը և Խարիփ Մագիստրոսը։

## Ճարտարապետությունը
Գլխավոր եկեղեցին՝ Կաթողիկեն, գմբեթավոր դահլիճ է՝ կառուցված մեծ տուֆ քարերից, որոնք տեղ-տեղ հասնում են 2 մետրի։ Բոլոր ճակատները զարդարված են զույգ որմնասյուների վրա հենված կամարներով, երեք պատերին մեծ եռանկյունաձև խորշեր կան։ Թմբուկը 12 նիստ ունի և ավարտվում է հովանոցաձև վեղարով։

Գավթի արևմտյան կողմում դրսից կլոր, ներսից խաչաձև եկեղեցու ավերակներն են, որից պահպանվել են հիմնապատը և պատերի ստորին շարքերը։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Սուսանա, Vahagn Grigoryan, Marcin Konsek, Arman musikyan, Լիլիթ85, Wikimedia Commons (CC BY-SA 3.0, CC BY-SA 4.0)։',
  photos_json = '["places/surb-petros-ekeghetsi/photo-wiki-1.webp","places/surb-petros-ekeghetsi/photo-wiki-2.webp","places/surb-petros-ekeghetsi/photo-wiki-3.webp","places/surb-petros-ekeghetsi/photo-wiki-4.webp","places/surb-petros-ekeghetsi/photo-wiki-5.webp","places/surb-petros-ekeghetsi/photo-wiki-6.webp","places/surb-petros-ekeghetsi/photo-wiki-7.webp","places/surb-petros-ekeghetsi/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-petros-ekeghetsi' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Աստվածածին եկեղեցին Ախթալայի վանքի գլխավոր եկեղեցին է։ Պարսպապատ վանքն Ախթալա քաղաքում է, Դեբեդի կիրճի փոքր սարահարթի վրա։ Այն հիմնադրվել է 10-րդ դարում և պատկանում է Հայ Առաքելական Եկեղեցուն։

## Վանքի պատմությունը
Ախթալան նախկինում կոչվել է Պղնձահանք, վանքը՝ Պղնձահանքի վանք։ Այն սկզբում Հայ Առաքելական Եկեղեցու վանք էր, 13-րդ դարում հանձնվել է հայ քաղկեդոնականներին, 1802 թվականից եղել է հույների կրոնական կենտրոն։ 21-րդ դարի սկզբին վանքը վերաբացվել է։

Գլխավոր եկեղեցին 13-րդ դարի առաջին քառորդում կառուցել է Իվանե Զաքարյան իշխանը։ Նա թաղված է եկեղեցու դռան մոտ։

## Ճարտարապետությունը
Վանքը բաղկացած է երեք եկեղեցուց, զանգակատնից, սրահից և քարաշեն կացարաններից։ Գլխավոր եկեղեցին խաչաձև գմբեթավոր է, կառուցված տեղական բազալտի խոշոր սրբատաշ քարերից։ Գմբեթը փլվել է։ Պատուհանների շրջանակները և ճակատները զարդարված են բուսական և երկրաչափական քանդակներով։

Ներսի պատերին պահպանվել են 13-րդ դարի որմնանկարներ։

## Ճանապարհը
Վանքը Երևանից 185 կմ հյուսիս է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Armen Manukov, H-dayan, Soghomon Matevosyan, Alexandrov Yuriy, Dav Sargsyan, Marcin Konsek, Wikimedia Commons (CC BY-SA 3.0, CC BY-SA 4.0)։',
  photos_json = '["places/surb-gevorg-ekeghetsi/photo-wiki-1.webp","places/surb-gevorg-ekeghetsi/photo-wiki-2.webp","places/surb-gevorg-ekeghetsi/photo-wiki-3.webp","places/surb-gevorg-ekeghetsi/photo-wiki-4.webp","places/surb-gevorg-ekeghetsi/photo-wiki-5.webp","places/surb-gevorg-ekeghetsi/photo-wiki-6.webp","places/surb-gevorg-ekeghetsi/photo-wiki-7.webp","places/surb-gevorg-ekeghetsi/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-gevorg-ekeghetsi' AND description IN ('', 'Պահպանվել են ավերակները։') AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Գրիգոր Լուսավորիչ եկեղեցին Կեչառիսի վանքի գլխավոր եկեղեցին է։ Վանքը Ծաղկաձոր քաղաքի հյուսիս-արևմուտքում է և Հայ Առաքելական Եկեղեցու Կոտայքի թեմի առաջնորդանիստն է։

## Վանքի պատմությունը
Կեչառիսը միջնադարյան Հայաստանի նշանավոր կրոնական և մշակութային կենտրոն էր, նաև գրչության կենտրոն։ Այստեղ են գործել Գրիգոր Մագիստրոսը և բանաստեղծ Խաչատուր Կեչառեցին։

## Վանքի կառուցումը
- 11-րդ դար. Գրիգոր Մագիստրոսը կառուցել է Սուրբ Գրիգոր Լուսավորիչ եկեղեցին։ Հարավային մուտքի արձանագրության մեջ նշված է 1033 թվականը
- 1203–1214 թվականներ. Վասակ Խաղբակյան իշխանը կառուցել է Կաթողիկե եկեղեցին, ճարտարապետը՝ Վեցիկ
- 1220 թվական. կառուցվել է Սուրբ Հարություն եկեղեցին
- 1223 թվական. նորոգվել է Սուրբ Նշան եկեղեցին
- 1248 թվական. Հասան իշխանը կնոջ՝ Մամքանի հետ վերանորոգել է ավերված շենքերը
- 1828 թվական. երկրաշարժից քանդվել է գլխավոր եկեղեցու գմբեթը
- 1998–2001 թվականներ. վանքն ամբողջովին վերականգնվել է բարերար Վլադիմիր Հարությունյանի միջոցներով

## Ճարտարապետությունը
Գլխավոր եկեղեցին գմբեթավոր դահլիճ է, արևմուտքից կից է քառասյուն գավիթը։ Նրա կողքին Սուրբ Նշան և Կաթողիկե եկեղեցիներն են. Կաթողիկեն վանքի ամենահարուստ զարդարված եկեղեցին է։ Սուրբ Հարություն փոքր եկեղեցին 120 մ արևմուտք է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ 23artashes, Soghomon Matevosyan, Beko, harutune, Սարո Հովհաննիսյան, Arman musikyan, Wikimedia Commons (CC BY-SA 3.0, CC BY-SA 4.0)։',
  photos_json = '["places/surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor/photo-wiki-1.webp","places/surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor/photo-wiki-2.webp","places/surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor/photo-wiki-3.webp","places/surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor/photo-wiki-4.webp","places/surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor/photo-wiki-5.webp","places/surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor/photo-wiki-6.webp","places/surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor/photo-wiki-7.webp","places/surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-grigor-lusavorich-ekeghetsi-tsaghka-dzor' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Գրիգոր եկեղեցին Ջուխտակ վանքի երկու եկեղեցիներից մեկն է։ Վանքն անտառապատ բլրի լանջին է, Դիլիջանի մոտ, և կիսավեր է։

## Վանքի պատմությունը
«Ջուխտակ» անունը ժողովրդական է. վանքն ունի զույգ եկեղեցի՝ Սուրբ Գրիգոր և Սուրբ Աստվածածին։ Պատերի արձանագրություններում հիշատակվում են նաև Պետրոսի վանք և Գիշերավանք անունները։

Սուրբ Աստվածածին եկեղեցին 1201 թվականին կառուցել է ճարտարապետ Սարգիսը՝ վանքի առաջնորդ Հայրապետի նախաձեռնությամբ։

## Ճարտարապետությունը
Սուրբ Գրիգոր եկեղեցին սրբատաշ քարից է (9,7 x 7,5 մ), գմբեթը չորս կամարի վրա է, ավանդատները զարդարված են նուրբ քանդակներով։ Սուրբ Աստվածածին եկեղեցին 15 մ արևմուտք է, միանավ է, երկթեք տանիքով, մուտքի երկու կողմերում՝ քանդակազարդ խաչքարեր։ Շուրջը միջնադարյան գերեզմանոց է։

## Ճանապարհը
Վանքը Դիլիջանից 3 կմ հյուսիս-արևմուտք է, Դիլիջան–Վանաձոր ճանապարհի աջ կողմում, Երևանից՝ 102 կմ։ Ճանապարհի վերջին մասը ոտքով է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Raffi Kojian, Nibirjanin, Valen1988, Wikimedia Commons (CC BY 4.0, CC BY-SA 4.0)։',
  photos_json = '["places/surb-grigor-dilijan/photo-wiki-1.webp","places/surb-grigor-dilijan/photo-wiki-2.webp","places/surb-grigor-dilijan/photo-wiki-3.webp","places/surb-grigor-dilijan/photo-wiki-4.webp","places/surb-grigor-dilijan/photo-wiki-5.webp","places/surb-grigor-dilijan/photo-wiki-6.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-grigor-dilijan' AND description IN ('', 'Պահպանվել են ավերակները։') AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Ստեփանոս եկեղեցին Աղջոց վանքի գլխավոր եկեղեցին է։ Վանքը Խոսրովի պետական արգելոցում է և կիսավեր է։

## Վանքի կառուցումը
- 1212–1217 թվականներ. Սուրբ Ստեփանոս եկեղեցին
- 1217–1234 թվականներ. գավիթը, որից պահպանվել է արևելյան պատերի մի մասը
- 1270 թվական. Սուրբ Պողոս-Պետրոս եկեղեցու շինարարական արձանագրությունը

## Ճարտարապետությունը
Սուրբ Ստեփանոս եկեղեցին գմբեթավոր է, ներսից՝ խաչաձև, չորս անկյուններում ավանդատներով։

Հյուսիսային կողմից նրան կից է Սուրբ Պողոս-Պետրոս եկեղեցին։ Մուտքի երկու կողմերում Պողոս և Պետրոս առաքյալների բարձրաքանդակներն են՝ միջնադարյան Հայաստանի քանդակագործության բացառիկ նմուշներից։ Շրջակայքում խաչքարերով հարուստ մեծ գերեզմանոց է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Beko, Soghomon Matevosyan, Wikimedia Commons (CC BY-SA 4.0)։',
  photos_json = '["places/surb-stepanos-elidja/photo-wiki-1.webp","places/surb-stepanos-elidja/photo-wiki-2.webp","places/surb-stepanos-elidja/photo-wiki-3.webp","places/surb-stepanos-elidja/photo-wiki-4.webp","places/surb-stepanos-elidja/photo-wiki-5.webp","places/surb-stepanos-elidja/photo-wiki-6.webp","places/surb-stepanos-elidja/photo-wiki-7.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-stepanos-elidja' AND description IN ('', 'Պահպանվել են ավերակները։') AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Աստվածածին եկեղեցին Բարձրաքաշ Սուրբ Գրիգորի վանքի գլխավոր եկեղեցին է։ Վանքն անտառում է, Դսեղ գյուղի մոտ, Մարց գետի ձորալանջին, և կիսավեր է։

## Վանքի պատմությունը
Վանքը 10–13-րդ դարերի է և նվիրված է Սուրբ Գրիգոր Լուսավորչին։ Այն միջնադարյան Հայաստանի հոգևոր և կրթական օջախներից էր, այստեղ է Մամիկոնյանների տոհմական գերեզմանոցը։

Ըստ 1221 թվականի արձանագրության՝ գլխավոր եկեղեցու կառուցումը սկսել է Մարծպան Մամիկոնյանը։

2014 թվականին վանքն ընդգրկվել է «Եվրոպա Նոստրա» կազմակերպության առավել վտանգված հուշարձանների նախնական ցանկում։

## Ճարտարապետությունը
Սուրբ Աստվածածին եկեղեցու խորանը հնգանիստ է, իսկ գմբեթը պահել են զույգ սյուներ։ Գմբեթը չի պահպանվել։ Պատերը հարուստ են քանդակներով և արձանագրություններով։ Հյուսիսից նրան կից է 10-րդ դարի միանավ եկեղեցին։

Գերեզմանոցում Սուրբ Հարություն մատուռն է (1234 թվական), որը տեղացիներն անվանում են «Ագռավի տապան»։

## Ճանապարհը
Վանքը Դսեղ գյուղից 2 կմ հյուսիս-արևելք է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Soghomon Matevosyan, Beko, Armenak Margarian, 23artashes, Wikimedia Commons (CC BY-SA 4.0)։',
  photos_json = '["places/surb-astvatsatsin-dsegh/photo-wiki-1.webp","places/surb-astvatsatsin-dsegh/photo-wiki-2.webp","places/surb-astvatsatsin-dsegh/photo-wiki-3.webp","places/surb-astvatsatsin-dsegh/photo-wiki-4.webp","places/surb-astvatsatsin-dsegh/photo-wiki-5.webp","places/surb-astvatsatsin-dsegh/photo-wiki-6.webp","places/surb-astvatsatsin-dsegh/photo-wiki-7.webp","places/surb-astvatsatsin-dsegh/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-astvatsatsin-dsegh' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Կաթողիկե Ծիրանավոր եկեղեցին Երևանի Ավան համայնքի հյուսիսային մասում է և կիսավեր է։ Այն վաղ միջնադարի հայկական ճարտարապետության լավագույն հուշարձաններից է։

## Եկեղեցու պատմությունը
Եկեղեցին 6-րդ դարի վերջին կառուցել է հակաթոռ կաթողիկոս Հովհան Բագարանցին, երբ Հայաստանը բաժանված էր Պարսկաստանի և Բյուզանդիայի միջև։ Կողքին եղել է կաթողիկոսական պալատը։

Քանդվելու ճշգրիտ տարին հայտնի չէ. ենթադրվում է, որ 1679 թվականի երկրաշարժից։ 1940 թվականին պատերն ամրացվել են, 1968 թվականին տարածքը բարեկարգվել է, 1978 թվականին պեղվել է կաթողիկոսարանի շենքը։

## Ճարտարապետությունը
Եկեղեցին դրսից ուղղանկյուն է, ներսից՝ խաչաձև, չորս խորանով և անկյունային խորշերով։ Չորս անկյուններում կլոր ավանդատներ են։ Նույն հորինվածքն ունեն ավելի ուշ կառուցված Սուրբ Հռիփսիմե և Սիսիանի Սուրբ Հովհաննես եկեղեցիները։

Ունի երկու մուտք՝ արևմտյան և հարավային։ Այստեղ է գտնվել Եզր կաթողիկոսի հայերեն և հունարեն գաղտնագիր արձանագրությունը (7-րդ դար)։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Liveon001, Soghomon Matevosyan, Liveon001 ©Travis Witt, Lubekar, Wikimedia Commons (CC BY-SA 3.0, CC BY-SA 4.0)։',
  photos_json = '["places/avani-katoghike/photo-wiki-1.webp","places/avani-katoghike/photo-wiki-2.webp","places/avani-katoghike/photo-wiki-3.webp","places/avani-katoghike/photo-wiki-4.webp","places/avani-katoghike/photo-wiki-5.webp","places/avani-katoghike/photo-wiki-6.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'avani-katoghike' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Հովհաննես եկեղեցին Ոսկեվազ գյուղում է։ Այն առանց գմբեթի բազիլիկ եկեղեցի է, կառուցվել է 7–12-րդ դարերում։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Liveon001, Wikimedia Commons (CC BY-SA 3.0)։',
  photos_json = '["places/surb-hovhannes-voskevaz/photo-wiki-1.webp","places/surb-hovhannes-voskevaz/photo-wiki-2.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-hovhannes-voskevaz' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Աստվածածին եկեղեցին Կարբի գյուղում է։

## Եկեղեցու կառուցումը
- 1338 թվական. կառուցվել է զանգակատունը
- 1691–1693 թվականներ. կառուցվել է եկեղեցին

## Ճարտարապետությունը
Եկեղեցին եռանավ բազիլիկ է, զանգակատունը նրանից առանձին է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Benoît Prieur, Armineaghayan, Soghomon Matevosyan, Wikimedia Commons (CC BY-SA 4.0, CC0)։',
  photos_json = '["places/surb-astvatsatsin-karbi/photo-wiki-1.webp","places/surb-astvatsatsin-karbi/photo-wiki-2.webp","places/surb-astvatsatsin-karbi/photo-wiki-3.webp","places/surb-astvatsatsin-karbi/photo-wiki-4.webp","places/surb-astvatsatsin-karbi/photo-wiki-5.webp","places/surb-astvatsatsin-karbi/photo-wiki-6.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-astvatsatsin-karbi' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Աստվածընկալ վանքը Երնջատափ և Հարթավան գյուղերի միջև է, Քասախ գետի կիրճի աջ ափին։ Անունը վանքում պահված «Աստվածընկալ Սուրբ Խաչ»-ից է։

## Վանքի կառուցումը
- 4–5-րդ դարեր. Գնթունի իշխանները կառուցել են Սուրբ Աստվածածին միանավ եկեղեցին
- 1207 թվական. Վաչուտյանների հովանավորությամբ եկեղեցին նորոգվել է, և այստեղ միաբանություն է հաստատվել
- 1244 թվական. ավարտվել է Սուրբ Նշան եկեղեցին՝ Կաթողիկեն։ Կառուցել են Քուրդ Վաչուտյան իշխանը և կինը՝ Խորիշահը
- 1250-ական թվականներ. հավանաբար ավարտվել է գավիթը
- 1827 թվական. երկրաշարժից ընկել է գմբեթի վերևի մասը
- հետագայում վանքը վերականգնվել է

## Ճարտարապետությունը
Կաթողիկեն գմբեթավոր դահլիճ է։ Արևմտյան շքամուտքի վերևում խաչերի և ութաթև աստղերի զարդանախշ է. աստղերը ներկված են կարմիր, խաչերը՝ սպիտակ։

Գավիթը քառասյուն է, կենտրոնական երդիկը զարդարված է շթաքարե քանդակներով, չորս սյուների խոյակներն ու խարիսխներն իրար չեն կրկնում։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Sose Markosyan, Soghomon Matevosyan, Dav Sargsyan, Wikimedia Commons (CC BY-SA 4.0, CC0)։',
  photos_json = '["places/astvatsynkal-vank/photo-wiki-1.webp","places/astvatsynkal-vank/photo-wiki-2.webp","places/astvatsynkal-vank/photo-wiki-3.webp","places/astvatsynkal-vank/photo-wiki-4.webp","places/astvatsynkal-vank/photo-wiki-5.webp","places/astvatsynkal-vank/photo-wiki-6.webp","places/astvatsynkal-vank/photo-wiki-7.webp","places/astvatsynkal-vank/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'astvatsynkal-vank' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Մշկավանքը Կողբ գյուղի մոտ է, անտառապատ բարձր սարահարթի վրա։ Վանքը չի գործում, պահպանվող հուշարձան է։

## Վանքի պատմությունը
Կառուցման թվականը հայտնի չէ. ճարտարապետությունից ելնելով՝ այն 12–13-րդ դարերի է։ 1955–1960-ական թվականներին վանքը վերանորոգվել է։

## Ճարտարապետությունը
Պահպանվել են Սուրբ Աստվածածին եկեղեցին, նրան կից գավիթը, գերեզմանոցը և կիսավեր մատուռ։ Գլխավոր շենքը դեղնակարմրավուն խոշոր սրբատաշ քարերից է։

Եկեղեցին միանավ է։ Արևելյան պատուհանի վերևում խաչ է, որի վերին թևին ցլի գլուխ է քանդակված։ Գավիթը ծածկված է խաչվող կամարներով և այդ կառուցվածքով նման է Հաղպատի ու Գանձասարի գավիթներին։

## Ճանապարհը
Վանքը Կողբից 3 կմ հարավ է։ Գյուղից տանող ճանապարհը գրունտային է և դժվարանցանելի։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Raffi Kojian, Soghomon Matevosyan, Gardmanahay, Wikimedia Commons (CC BY 4.0, CC BY-SA 4.0)։',
  photos_json = '["places/mshkavank/photo-wiki-1.webp","places/mshkavank/photo-wiki-2.webp","places/mshkavank/photo-wiki-3.webp","places/mshkavank/photo-wiki-4.webp","places/mshkavank/photo-wiki-5.webp","places/mshkavank/photo-wiki-6.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'mshkavank' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Խորակերտի վանքը Ջիլիզա գյուղում է, Լալվար լեռան արևմտյան փեշերին։ Վանքը չի գործում։

## Վանքի պատմությունը
Ըստ արևմտյան ճակատի արձանագրության՝ վանքը և գավիթը կառուցվել են 1251 թվականին։ Մասնագետների կարծիքով եկեղեցու հիմնական մասն ավելի հին է՝ 11-րդ դարի։

Վանքը պարսպապատ է եղել։ Պահպանվել են եկեղեցին, կիսավեր գավիթը, մատուռների և սեղանատան ավերակները, քանդակազարդ գերեզմանաքարերը։

## Ճարտարապետությունը
Վանքը նշանավոր է եկեղեցու գմբեթով, որի նմանը հայկական ճարտարապետության մեջ չկա. թմբուկի ներքևի կեսը կազմված է 30 խիտ շարված վեցանիստ սյուներից։ Ներսից գմբեթը հենված է վեց խաչվող կամարների վրա։

## Ճանապարհը
Վանքը սահմանի մոտ է՝ Վրաստանի սահմանապահների հսկողության գոտում։ Գնալուց առաջ պետք է ճշտել՝ այցելել կարելի՞ է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Soghomon Matevosyan, თავისუფალი-ადამიანი-თემო, Raffi Kojian, Wikimedia Commons (CC BY 4.0, CC BY-SA 4.0)։',
  photos_json = '["places/khorakerti-vank/photo-wiki-1.webp","places/khorakerti-vank/photo-wiki-2.webp","places/khorakerti-vank/photo-wiki-3.webp","places/khorakerti-vank/photo-wiki-4.webp","places/khorakerti-vank/photo-wiki-5.webp","places/khorakerti-vank/photo-wiki-6.webp","places/khorakerti-vank/photo-wiki-7.webp","places/khorakerti-vank/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'khorakerti-vank' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Դեղձուտի վանքն անտառում է, Աճարկուտ գյուղից հարավ-արևմուտք։ Վանքը կիսավեր է։

## Վանքի պատմությունը
Վանքի սկզբնական անունը հայտնի չէ։ Ոճից և արձանագրություններից ելնելով՝ այն վերագրվում է 13-րդ դարին։ Վանքը հիմնադրել է Առաքել վարդապետը, որի օրոք այն եղել է նաև գրչության օջախ։ Նրա գերեզմանը եկեղեցու նախագավթում է։

## Ճարտարապետությունը
Գլխավոր եկեղեցին փոքր է (10,1 x 8,5 մ), կառուցված մոխրագույն և դեղնավարդագույն սրբատաշ քարերից, ունեցել է կլոր թմբուկով գմբեթ։ Ամենագեղեցիկ մասն արևմտյան մուտքն է՝ բուսական և երկրաչափական նուրբ քանդակներով և վեցթև աստղերի շարքով։

Արևմուտքից կից է գավիթը, 5 մ հյուսիս՝ երկրորդ եկեղեցին։ Մուտքի մոտ Պողոս և Քաղաք վարպետների խաչքարն է։

## Ճանապարհը
Վանքն Աճարկուտից 9 կմ հեռու է։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Soghomon Matevosyan, Wikimedia Commons (CC BY-SA 4.0)։',
  photos_json = '["places/deghdzuti-vank/photo-wiki-1.webp","places/deghdzuti-vank/photo-wiki-2.webp","places/deghdzuti-vank/photo-wiki-3.webp","places/deghdzuti-vank/photo-wiki-4.webp","places/deghdzuti-vank/photo-wiki-5.webp","places/deghdzuti-vank/photo-wiki-6.webp","places/deghdzuti-vank/photo-wiki-7.webp","places/deghdzuti-vank/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'deghdzuti-vank' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սրվեղի վանքը Այգեհովիտ գյուղի մոտ է, անտառի բացատում։ Վանքը չի գործում, կիսավեր է և վերականգնվում է։

## Վանքի կառուցումը
- 1152 թվականը նշված է Սուրբ Նշան եկեղեցու արձանագրության մեջ
- 1889 թվական. Այգեհովտի բնակիչները քահանա Տեր Հովհաննեսի ղեկավարությամբ կառուցել են Սուրբ Աստվածածին եկեղեցին, որից պահպանվել են պատերը

## Ճարտարապետությունը
Գլխավոր՝ Սուրբ Նշան եկեղեցին գմբեթավոր դահլիճ է։ Պատերի ներքևի մասը մուգ վարդագույն սրբատաշ քարից է, վերևն ու գմբեթը՝ թրծած աղյուսից։ Կիրանցի վանքից հետո սա այս կողմերի՝ միջնադարում կառուցված երկրորդ աղյուսաշեն եկեղեցին է։ Թմբուկը երկար է, 12 նիստով, վեղարը՝ սրածայր։ Պատերի մեջ ագուցված են ավելի հին խաչքարերի կտորներ։

## Ճանապարհը
Վանքն Այգեհովիտից 3 կմ հարավ-արևմուտք է՝ Խաչի Տակ կոչվող վայրում։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Raffi Kojian, Wikimedia Commons (CC BY 4.0)։',
  photos_json = '["places/srveghi-vank/photo-wiki-1.webp","places/srveghi-vank/photo-wiki-2.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'srveghi-vank' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Աստվածածին եկեղեցին, որը կոչվում է նաև Փոքր Մարինե, Արթիկ քաղաքում է, Սուրբ Գևորգ եկեղեցու կողքին։ Կառուցման թվականը հայտնի չէ. հատակագծից ելնելով՝ այն վերագրվում է 4–6-րդ դարերին։ Եկեղեցին կիսավեր է։

## Ճարտարապետությունը
Եկեղեցին գմբեթավոր է, խաչաձև և՛ ներսից, և՛ դրսից։ Խաչի արևմտյան թևը երկար է և շրջապատված է եղել սյունասրահով։ Մուտքերն արևմտյան և հյուսիսային կողմերում են։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Bertramz, Travis K. Witt, Wikimedia Commons (CC BY-SA 3.0, CC BY-SA 4.0)։',
  photos_json = '["places/surb-astvatsatsin-artik/photo-wiki-1.webp","places/surb-astvatsatsin-artik/photo-wiki-2.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-astvatsatsin-artik' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Սուրբ Գևորգ եկեղեցին Արթիկ քաղաքում է։ Ենթադրվում է, որ այն կառուցվել է 5-րդ դարում։

## Ճարտարապետությունը
Եկեղեցին կառուցված է Արթիկի վարդագույն սրբատաշ տուֆից և դրսից շատ նման է Մաստարայի եկեղեցուն։ Աղոթասրահը ծածկված է եղել լայն գմբեթով, որը մեզ է հասել ավերված։ Մուտքերը երկուսն են. գլխավորը՝ արևմուտքից, մյուսը՝ հարավից։

Որմնասյուների խոյակները և պատուհանների պսակները զարդարված են քանդակներով՝ խաղողի ողկույզ ու տերև, նռան և արմավենու տերև։

2019 թվականին սկսվել է եկեղեցու վերականգնումը։

Աղբյուրը՝ հայերեն Վիքիպեդիա։',
  photos_json = '[]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'surb-gevorg-artik' AND description = '' AND photos_json = '[]';

UPDATE places SET
  description = 'Երիցավանքը Արծվանիկ գյուղից արևելք է, բարձր սարահարթի վրա։ Այն 5–11-րդ դարերի հուշարձան է։

## Վանքի պատմությունը
Վանքը 5-րդ դարում հիմնադրել է Սյունյաց մետրոպոլիտ Երիցակը։ Պահպանվել են պարիսպների հետքերը և մատուռի ավերակները։

## Ճարտարապետությունը
Սուրբ Նախավկա եկեղեցին կառուցված է կիսամշակ բազալտից և իր հորինվածքով եզակի է հայկական ճարտարապետության մեջ. այն միանավ թաղածածկ դահլիճ է, որի հյուսիսային և հարավային պատերը բաց կամարաշարեր են։ Հետո եկեղեցին, հավանաբար պաշտպանության համար, շրջափակվել է կրկնակի պատերով։

Աղբյուրը՝ հայերեն Վիքիպեդիա։ Լուսանկարները՝ Soghomon Matevosyan, Wikimedia Commons (CC BY-SA 4.0)։',
  photos_json = '["places/yeritsavank/photo-wiki-1.webp","places/yeritsavank/photo-wiki-2.webp","places/yeritsavank/photo-wiki-3.webp","places/yeritsavank/photo-wiki-4.webp","places/yeritsavank/photo-wiki-5.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 'yeritsavank' AND description = '' AND photos_json = '[]';

-- Ինչ է անում այս ֆայլը. լրացնում է նշանավոր վանքերի էջերը. նկարների ցանկը՝ scripts/place-photos.json։
