-- 0160. Մայր Աթոռի մատուռ-մկրտարանի էջը. տեղեկություն և 8 լուսանկար (տիրոջ խնդրանքով, 2027-01-01)։
-- Աղբյուրը՝ armenianchurch.org-ի երկու էջը, որոնց հղումները տվել է տերը (Մայր Աթոռի շինությունները և օծման լուրը, 27.09.2008)։
-- Լուսանկարները՝ Wikimedia Commons, հեղինակների անունները պարտադիր են, նշված են տեքստի վերջում։
-- Նկարների ֆայլերը R2-ում պետք է դնել այս migration-ից առաջ (docs/work/features.md)։
UPDATE places SET
  description = 'Սուրբ Վարդան և Սուրբ Հովհաննես Մկրտիչ մատուռ-մկրտարանը գտնվում է Մայր տաճարի հյուսիսային կողմում և ծառայում է որպես Մայր Աթոռի մկրտարան։

## Օծումը
Մատուռ-մկրտարանն օծվել է 2008 թվականի սեպտեմբերի 26-ին՝ Գարեգին Բ Ամենայն Հայոց Կաթողիկոսի ձեռամբ։ Վեհափառ Հայրապետը Սրբալույս Մյուռոնով օծեց Սուրբ Սեղանը, չորս ավետարանիչների անունները կրող խորանի սյուները և Սուրբ Ավազանները։

## Կառուցումը
Կառուցվել է Հայաստանի չորրորդ նախագահ Արմեն Սարգսյանի հովանավորությամբ։ Ճարտարապետը Ջիմ Թորոսյանն է։

Ժամանակին մկրտարանը Ղազարապատ շենքի մի հատվածում էր, քանի որ խորհրդային շրջանում հնարավոր չէր նոր մկրտարան կառուցել։

Աղբյուրը՝ Մայր Աթոռ Սուրբ Էջմիածնի կայք (armenianchurch.org)։ Լուսանկարները՝ Wikimedia Commons. Marcin Konsek, Emma YSU, Սոնա Խոսրովյան, Valen1988 (CC BY-SA 4.0), Arman musikyan (CC BY-SA 3.0), Palickap (CC BY 4.0)։',
  active = 'yes',
  photos_json = '["places/s-vardan-ev-s-hovhannes-mkrtich/photo-wiki-1.webp","places/s-vardan-ev-s-hovhannes-mkrtich/photo-wiki-2.webp","places/s-vardan-ev-s-hovhannes-mkrtich/photo-wiki-3.webp","places/s-vardan-ev-s-hovhannes-mkrtich/photo-wiki-4.webp","places/s-vardan-ev-s-hovhannes-mkrtich/photo-wiki-5.webp","places/s-vardan-ev-s-hovhannes-mkrtich/photo-wiki-6.webp","places/s-vardan-ev-s-hovhannes-mkrtich/photo-wiki-7.webp","places/s-vardan-ev-s-hovhannes-mkrtich/photo-wiki-8.webp"]',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE id = 's-vardan-ev-s-hovhannes-mkrtich' AND description = '' AND photos_json = '[]';

-- Ինչ է անում այս ֆայլը. լրացնում է մեկ սրբավայրի էջը (/places/s-vardan-ev-s-hovhannes-mkrtich). եթե էջն արդեն լրացված է, ոչինչ չի փոխում։
