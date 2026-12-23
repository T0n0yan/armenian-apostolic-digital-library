# Նոր հնարավորություններ

## Հիմա
Մաքրված է 2026-12-14-ին. ամեն բաժին՝ մեկ ճյուղ, staging-ը հավաքվում է միայն դրանցից (README «Կայքի բաժինները»)։
Կանոն. ամեն ինչ նախ staging, production միայն տիրոջ խոսքով (CLAUDE.md)։ **Հիմա պռոդ ոչինչ չի գնում** (տիրոջ որոշում, 12-14)։
Հերթականությունը (տիրոջ որոշում). Կարգեր և վարքեր → Սպասք → Պատարագամատույց → 3D եկեղեցիներ։

- **Կարգերի նոր դիզայն** — `feat/church-design` (Կարգերի ճյուղի վրա), միայն staging։ Գաղափարներ → տիրոջ «այո» → քայլ առ քայլ։
- **Կարգեր և վարքեր (վերամշակում)** — `feat/spiritual-guide`, միայն staging։ Աուդիտ (նկարներ), հետո քայլ առ քայլ տիրոջ հետ։
  2026-12-22. քայլ 1՝ միասնական տեսք (ChurchHero, 3 աստիճանի քարտեր, ծալված քայլեր, տառաչափ) staging-ում է։ Քայլ 2՝ «հետաքրքիր» դիզայն (տիրոջ հետ)։

- **Կարգերի նոր դիզայն, v3** — `feat/church-design`, staging `/church` (2026-12-23-ից բաժնի հիմնական դիզայնն է, տիրոջ որոշում)։ Ինտեգրված են բոլոր էջերը՝ իրենց իսկական տեքստերով (խորհուրդներ, ծիսակարգեր, պատարագ, ժամերգություններ, տոնացույց, պահք, վարք եկեղեցում, սպասք, ՀՏՀ, «Ի՞նչ անել, երբ…»), հին հասցեները գործում են։ 2026-12-23՝ տիրոջ 15 կետը արված է (դատարկ տեղեր, վերնագրերի չափ, որոնում, կենտրոնացում, բացվելիս չի ցատկում)։ Սպասում է տիրոջ պատասխաններին՝ `docs/work/church-v3-questions.md`։ Հետո՝ սպասքի դինամիկ 3D-ն, ամենավերջում՝ իսկական նկարներ ու մանրանկարներ (իրավունքները ստուգել)։ 2026-12-23՝ «Այսօր» կոճակը սլայդերից հանված է, «⚑ Ճշտել»-ի բացատրությունը երևում է միայն այն էջում, որտեղ նշանը կա։ Սպասում է տիրոջ ընտրությանը՝ էջերի նոր դասավորությունը (Ա՝ մոդել/ցանկ ձախում, քարտեր աջում, Բ՝ մեկ մաս մեկ քարտում)։

- **Մագաղաթ «Ի՞նչ անել, երբ…»-ում** — `feat/spiritual-guide`, staging։ `/church/v1`՝ մագաղաթ, `/church/v2`՝ կենաց ծառ (SVG + CSS), `/church`՝ քարտեր։ Տերը համեմատում է։

## Հերթ

### Կարգեր և վարքեր + Հոգևոր ուղեցույց (staging, `feat/spiritual-guide`)
Արված staging-ում. բաժինների մեկ ցանկ (`app/utils/sections.ts`), «Ուղեցույցներ» աղյուսակ և ադմին (`/admin/guides`, իրավունք `guides`),
Վարք եկեղեցում (աղբյուրներով, «Ինչպես խաչակնքվել»), Յոթ խորհուրդներ, Թաղում և հիշատակության օրեր, «Ի՞նչ անել, երբ…», ՀՏՀ և
«Գրեք ձեր հարցը», «ինչ էին փնտրում ու չգտան», Տոնացույց և պահքեր, Շարականներ, Ժամերգություններ։ Բոլոր տեքստերը սևագիր են (⚑ Ճշտել)։
1. Աուդիտ (հեռախոս/համակարգիչ, լույս/մութ). դիզայն, ֆունկցիա, էջի կշիռ, մատչելիություն, բովանդակության բացեր։
2. Ուղղումներ քայլ առ քայլ (դիզայնը՝ միայն տիրոջ «այո»-ից հետո)։
3. Հին `/church/patarag`-ը («հետևելու ռեժիմ», ՕՐԻՆԱԿ) և նրա տվյալները (`liturgy_lines`, 0062) **չջնջել** (տիրոջ որոշում). կայքում
   Պատարագամատույցը՝ նոր սպիտակ գրքույկը (`/liturgy`)։ Թե ինչպես հղվել, որոշել Կարգերի վերամշակման ժամանակ։
4. Ճյուղում կան ամբողջ կայքի փոփոխություններ (գույներ, տառաչափ, rem, «← Հետ»). պռոդից առաջ նկարել նաև Գրադարանի էջերը։
5. 2026-12-14 արված staging-ում. 6 բաժին (`app/data/church-sections.ts`), «Ի՞նչ անել, երբ…» քայլերը՝ թեմայի էջերում, ուղեցույցի էջում մեկ ցուցակ (առանց «Բովանդակություն»-ի), Բարեկենդան՝ «Պահքի նախօրե», ընթերցողի հարցի ծանուցում «Կապ» թեմայում։ Migrations 0086–0088։
6. ⚑ Պսակի արգելված օրերը. տերը ճշտում է քահանայի հետ (3 աղբյուր տարբեր են, տես `situations.ts`-ի `check`)։ Պատասխանից հետո՝ մեկ տեքստ ՀՏՀ q-28-ում, «when» ուղեցույցում և Պսակ էջում։

### Եկեղեցական սպասք 3D (staging, `feat/church-vessels`)
2026-12-23. ավելացվեց մասնատուփ «Գառն Աստծո», նշխար Խաչելությամբ և գրակալ։ ⚑ Տերը նայում է նշխարի դրոշմի մանրամասները։
0. **Թույլ հեռախոսներ** (տիրոջ խնդրանք, 2026-12-19). merge անել `feat/device-3d`, `graphicsTier()`-ով՝ off → նկարները (3D չբեռնել), lite → ցածր որակ/առանց ծխի (տեսքը՝ տիրոջ «այո»-ից հետո), `webglcontextlost` → նկարներ + `lowerGraphicsTier("off")`։
Ստեղծված է `feat/spiritual-guide`-ի վրա (ցուցադրվում է /church/symbols-ում)։ Մեջը՝ `app/vessels3d/`, `public/vessels/`, `scripts/vessels3d/`,
`design/vessels/` (բնօրինակ լուսանկարներ), `app/church3d/canvas-tools.tsx`, three.js։ Հին 5 ճյուղը (`feat/church-vessels-3d`,
`feat/vessels-aghavni`, `feat/vessels-descriptions`, `feat/vessels-masnatup`, `ccr-4e828edf-lnxsfz`) այլևս պետք չեն։
1. Կարգերից հետո. առարկաների ձևերը և նկարագրությունները (տիրոջ ցանկով)։ `feat/spiritual-guide`-ի փոփոխությունները՝ merge այստեղ։
2. 2026-12-14 արված staging-ում. տարբերակներ (Մասնատուփ ×2, Խաչվառ ×3՝ մեկ անունով), նկարագրություններից հանված է մոդելի մասին տեքստը, աշտանակը արծաթագույն, հեռախոսում վեր-վար՝ էջի ոլորում։
3. **Սափորը (Փարչ) նորից կառուցել՝ ավելի գեղեցիկ և կոկիկ** (տիրոջ խնդրանք, 2026-12-14)։ Տիրոջ սպասքը արծաթից է՝ նոր առարկաները նույնպես արծաթագույն։
   2026-12-23 արված staging-ում. սափորի բռնակը կպած է մարմնին, խաչվառների հետքերը մաքրված են, լիաէկրանում՝ նախորդ/հաջորդ, ամեն առարկա ունի իր հղման քարտը, աղունիկը 3 անգամ արագ է բացվում։
4. Նկարագրությունները համեմատել Առաքելական Եկեղեցու պաշտոնական տեքստերի հետ (նշանակությունը, ոչ թե մոդելը)՝ քահանայի ստուգումով (⚑)։

### Պատարագամատույց (staging, `feat/pataragamatuyc-s0nmy0`)
Main-ից է, մենակ կարող է թողարկվել։ Սպիտակ գրքույկը ստուգված է. տերը ունի մի քանի ուղղում, հետո՝ պռոդ (միայն տիրոջ խոսքով)։
`patarag.tsx` (789 տող) և `patarag-editor.tsx` (306) 200-ից մեծ են. բաժանել այդ փուլում։

### 3D եկեղեցիներ (staging, `feat/church-3d`, սպասման)
Main-ից, միայն իր ֆայլերով + `claude/epic-dirac-eps7ml`-ի «սահուն կանգառ» commit-ը։ Migrations 0054–0055։ Տիրոջ հակումը՝ եկեղեցիների
տիպեր/ձևեր մասերի անուններով։ `canvas-tools.tsx`-ը և լրիվ էկրանի CSS-ը կա նաև Սպասքում. staging-ում միավորելիս՝ նույնը։

### Գրադարան (production, `main`)
1. Ամեն նյութի տակ աղբյուրի/հեղինակի տող։
2. «Հայտնել սխալի մասին» կոճակ նյութի էջում։
3. Սաղմոսների ցանկում «Շուտով» նշում դեռ չավելացվածների համար և համարակալման բացատրություն։
4. Ընթերցանության առաջընթաց ըստ բաժնի։
5. Պահված նշման հատվածը խմբագրել (բառ առ բառ հանել/վերադարձնել, նոր տեքստ գրել չի կարելի. մանրամասն՝ `archive`-ում կամ git-ի պատմության մեջ, 2026-11-14)։
6. ⚑ Ստուգել՝ արվա՞ծ է «Ավելացնել բառարանում» տեքստի ընտրությունից (ադմին, 2026-11-12). `glossary-term-sheet.tsx`-ում նման կոճակ կա։
7. Ավելի ուշ՝ աուդիոյի օպտիմալացում, տառատեսակներ, պատկերներ։

### Նոր բաժիններ (դեռ ոչ մի տեղ)
- **Աստվածաշունչ**. նոր ճյուղ main-ից, նոր տող README-ի աղյուսակում, migrations՝ 0066-ից (կամ ավելի մեծ, եթե staging-ում արդեն զբաղված է)։
  Պատրաստ է օգնել. `app/utils/sections.ts` (staging-ում, Ուղեցույցի ճյուղում), «Որտեղ էիք կանգնել» (`utils/last-place.ts`)։
  ⚠ `sections.ts`-ը main-ում դեռ չկա. եթե Աստվածաշունչը production գնա Ուղեցույցից առաջ, բաժինը գրել main-ի հին ձևով կամ նախ միայն `sections.ts`-ը առանձին `feat/` ճյուղով հանել main։

## Արված
- 2026-12-21 — Արտաքին հղումների պահակ (production, [PR #338](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/338)). ամեն կիրակի ստուգում է նյութերի և սրբավայրերի արտաքին կայքերը (վերահղում ուրիշ կայք, ժամկետանց դոմեն, վաճառվող/անպատշաճ էջ, չհաստատված նոր կայք), `/admin/links`, նամակ տիրոջը և թիմի խմբին։ Հետո՝ վերնագիր, «Մաքուր է», «Նայել», մեկ սեղմումով հաստատում ([PR #342](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/342))։ Migrations 0124, 0126։
- 2026-12-21 — Հեռախոսի քեշ (production, [PR #337](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/337)). բացված էջը պահվում է հեռախոսում, թարմանում է միայն փոխվածը (`/api/offline-changes`), «Ինտերնետը բացակայում է» էջը հանված է։
- 2026-12-15 — Կարգեր և վարքեր, աուդիտ և 3-րդ փուլ (միայն staging). բաժինները բացվում են իրենց ներքին էջով, նոր անուններ (Ծիսակարգեր, Եկեղեցու կառուցվածքը, Հոգևորականների աստիճաններ…), «Բոլոր հարցերը» ՀՏՀ էջում, 3 նոր թեմա «Վարք եկեղեցում»-ում, 14 ծիսակարգ աղբյուրներով, 9 աստիճան, Պատարագը՝ 4 մասով, հարցականներ, քահանայի հարցերի ցանկ (`docs/content/priest-questions-2026-12-15.md`)։ Ճյուղ `feat/spiritual-guide` → staging, migration 0093։
- 2026-12-16 — Գլխավոր էջի վերնագիր և նկարագրություն (LinkedIn/Telegram քարտ). «Apostolic.am — Հայաստանյայց Առաքելական Սուրբ Եկեղեցուն նվիրված», նոր նկարագրություն («…առցանց հարթակ՝ աղոթքներով, եկեղեցական կարգերով…»), կիսվելու նկարում՝ «Սուրբ» (`og-image.png?v=4`)։ Ճյուղ `fix/home-title` → staging և production ([#330](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/330), [#331](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/331))։
- 2026-12-15 — Գլխավոր էջ. «Հայաստանյայց Առաքելական Սուրբ Եկեղեցուն նվիրված», հեռախոսում՝ մեկ տողով (պռոդ, https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/328)։
- 2026-12-12 Մյուռոնաթափ աղունիկ՝ 3D (`feat/vessels-aghavni`) — staging-ում, տերը ընդունեց։ Հնեցված արծաթ, թևերը բացված, ոտքերը՝ ճանկերով գնդի վրա։ Production՝ միայն տիրոջ խոսքով։
- 2026-12-10 — Կառավարման էջում «Որտեղից են մտնում» քարտեզ. «Հայաստան» (մարզերը ներկված ըստ այցելուների + քաղաքների շրջաններ) և «Աշխարհ» (քաղաքներ), տակը՝ մարզեր, երկրներ, քաղաքներ ցանկով։ Տեղը Cloudflare-ից (IP-ով, մոտավոր), IP-ն չի պահվում։ Ճյուղ `feat/visitor-geo` → staging և production ([#259](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/259)), migration 0077։ Հետո՝ քարտեզի ուղղում ([#261](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/261)) և «Իրական այցելուներ» (օրը մեկ, առանց ռոբոտների), «Ռոբոտներ» ըստ անվան, ճշգրիտ մարզ տեղորոշումից ([#262](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/262), migrations 0078–0079)։
- 2026-12-10 — Տեքստում խմբի գրառման Telegram-ի հղումը կայքում բացում է կայքի էջը (`/post/<id>`), Telegram-ի շեղ տառերը կայքում էլ են շեղ։ Ճյուղ `fix/telegram-links-italic` → staging և production ([#256](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/256))։
- 2026-12-10 — Սաղմոսները իրար հետևից. 3 վրկ օղակ կոճակի շուրջը և «Հաջորդը՝ Սաղմոս N · Չեղարկել», ներքևի գոտում էլ, նույն նվագարկիչով (iPhone, կողպված էկրան), ⏮ ⏭ կողպված էկրանին։ Ճյուղ `feat/psalm-autoplay` → staging և production ([#255](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/255), [#257](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/257))։

## Կարևոր մյուսների համար
- 2026-12-22 — «Տառաչափ» կարգավորումը (12–22px) staging-ում փոխում է ամբողջ կայքը, նաև 16-ից ներքև (`uiScale`, `feat/spiritual-guide`)։ Կոդում **px տառաչափ չգրել** (`text-[15px]`, `leading-[24px]`, CSS `font-size: 13px`). միայն սանդղակ կամ rem, այլապես տեքստը չի հետևի կարգավորմանը։ Px-ը rem դարձված է Կարգերի, Սպասքի, Պատարագամատույցի և 3D եկեղեցիների ճյուղերում։
- 2026-12-21. Telegram-ը staging-ի բոտի token-ը մերժում է («Unauthorized»). staging-ից ոչ մի բոտի նամակ չի գնում (նաև գրանցման)։ Նոր token՝ Cloudflare-ում (Ինտեգրացիաներ)։ Արտաքին հղումների պահակի նամակը՝ `notifyOwner` (`telegram.server.ts`)։
- 2026-12-21. Հեռախոսը (`public/sw.js`) նյութերի էջերը պահում է, մինչև `/api/offline-changes`-ը ասի, որ փոխվել են. Worker-ի պատասխանները կրում են `X-Content-Version`/`X-Build`։ Նոր հանրային էջի բաժին ավելացնելիս տես `keptUntilChanged` (`docs/ARCHITECTURE.md`, «Հեռախոսի քեշ»)։
- 2026-12-15 — Migrations 0093–0104 զբաղված են (`feat/spiritual-guide`, staging). նորը՝ 0105-ից։ Տերը կոդի տեքստերը փոխում է `/admin/texts`-ում (`content_edits`). կոդում տեքստ փոխելիս հիշել, որ տիրոջ խմբագրումը կարող է վրան լինել։ Քահանայի ուղղումները (2026-12-16)՝ 0100–0101, սպասքի 3D տեքստերը՝ `feat/church-vessels`, Պատարագամատույցը՝ `feat/pataragamatuyc-s0nmy0`։ `/church/section/<key>`-ը բաժին ունեցողների համար 301 է տալիս իր էջին (`ChurchSection.home`)։ Ուղեցույցի բլոկի «Ինչո՞ւ», «Ինչպե՞ս պատրաստվել», «Ինչպե՞ս դիմել» վերնագրերը՝ հարցականով։
- 2026-12-17 — Կարգերի հարցերը email-ով՝ `questions@apostolic.am` (Resend, `app/data/email.server.ts`). `RESEND_API_KEY`-ը միայն պռոդի worker-ում է, staging-ում email չկա։ Ուրիշ բաժին email ուղարկելու համար՝ `emailTeam()`։

- 2026-12-15 — `feat/spiritual-guide`-ի «Պատարագ և ժամերգություններ» բաժինը հղվում է `/liturgy` (Պատարագամատույց, `feat/pataragamatuyc-s0nmy0`), իսկ `/church/liturgy`-ն մեջբերում է գրքից (0089–0090). Կարգեր և վարքերը պռոդ՝ Պատարագամատույցի հետ միասին, կամ հղումը հանել։
- 2026-12-14 — Ճյուղերի մաքրում. staging = main + `fix/dialog-focus-android-audio` + `docs/architecture-map` + `feat/church-vessels` (իր մեջ՝ `feat/spiritual-guide`) + `feat/pataragamatuyc-s0nmy0` + `feat/church-3d`։ **Staging-ում ուղղակի commit մի արեք**. փոխեք բաժնի ճյուղը, հետո merge staging։ Migrations 0054–0076 զբաղված են այս ճյուղերում, main-ում՝ մինչև 0084. նորը՝ 0085-ից։
- 2026-12-10 — Migrations 0077–0079 զբաղված են (production). նորը՝ 0080-ից։ Նոր ռոբոտ ճանաչելու համար՝ տող `app/utils/bots.ts`-ում։ Այցելուի օրական նշանը՝ `root.tsx` (`library-visit-day`). նոր «այցի» հարցումներ մի ավելացրեք, օգտագործեք այն։
- 2026-12-04 — `feat/spiritual-guide`-ում «Տառաչափ»-ի առավելագույնը 22 է և այն փոխում է html-ի տառաչափը (`--ui-scale`). նոր UI-ում տառաչափն ու բացատները՝ rem-ով, ոչ px։
- 2026-12-04 — Migration 0075 զբաղված է (`faq_title`)։ `feat/spiritual-guide`-ում (staging) կան ամբողջ կայքի փոփոխություններ, որոնք production կգնան «Կարգեր և վարքեր»-ի հետ. `BackLink` (← հետ՝ `navigate(-1)`), բաց թեմայի գույներ (`--muted/--faint/--gold`), քարտերը 88%, մեծատառ պիտակներ չկան, `--fab-space`, `--focus-ring`, rem տառաչափեր (`text-caption` … `text-h1`), մենյուի պատկերակների անուններ, փակ մենյուն `inert`։ Կանոնները՝ `docs/DESIGN.md` բաժին 5 (այդ ճյուղում)։
- 2026-11-28 — Migrations 0054–0055 (3D եկեղեցիներ) և 0056–0065 (Ուղեցույց) զբաղված են միայն staging-ում. նորը՝ 0066-ից։ Նոր իրավունք (staging)՝ `guides`։ `app/data/church.ts`-ում `CHURCH_SECTIONS` այլևս չկա (Ուղեցույցի ճյուղում)։
- 2026-11-17 — Բագերի համար. տեսանյութի քարտի նշանը այժմ «▶ Դիտում եք» է (տիրոջ որոշում, app.css)։ Ձայնագրության գոտին՝ `audio-dock.ts` (video-dock-ի նման), նրա `<audio>`-ը ունի `.audio-dock-audio` դաս։
- 2026-11-17 — Կայքի անունը **Apostolic.am** է (`SITE_NAME`). նոր տեքստերում «Հոգևոր ժառանգություն» չգրել։ Ինտեգրացիաներ՝ BotFather-ում բոտի/Mini App-ի անունը դեռ հինն է (տես իրենց Հերթը)։
- 2026-11-16 — QA-ն (`.github/workflows/qa.yml`) ամրացված է `ubuntu-24.04`-ին. `ubuntu-latest`-ը դարձել է 26.04, որտեղ Playwright 1.56-ը չի տեղադրվում։ Playwright-ը թարմացնելուց հետո կարելի է վերադարձնել։
- 2026-11-16 — Նվագող տեսանյութը այլ էջ գնալիս տեղափոխվում է `.video-dock` (ձախ ներքև, `app/utils/video-dock.ts`)։ Ձախ ներքևում նոր ֆիքսված տարր դնելիս հաշվի առնել։
- 2026-11-15 — Չատը (`/namak`) փակ է `PRIVATE_CHAT_OPEN`-ով (`app/utils/private-chat.ts`). կոդը և տվյալները մնում են, `PrivateChatPresence`-ը չհանել՝ նրանով է գալիս տիրոջ ծանուցումը։
- 2026-11-14 — Էջի տեսքը (վերնագիր, քարտեր, կոճակներ) փոխելիս թարմացրեք նաև նրա կմախքը՝ `app/components/page-skeleton.tsx`։
- 2026-11-12 — UI-ի ամեն փոփոխություն՝ `docs/DESIGN.md`-ով (5 կլորացում, `liquid-sheet` լողացող տարրերին, մեծ վահանակներին blur չդնել)։ Էջերի որոնումը միայն անկյունի կոճակից (`ExpandingSearch`), վերնագրի տակ դաշտ չդնել։
- Ցանկում կամ էջում Telegram-ի նկար ցույց տալիս՝ `mediaCardUrl()` (`/media/…?w=800`, 800 px WebP), ավետարանի շապիկը՝ `gospelVideoCover(post, true)`. `mediaUrl()`-ի բնօրինակը միայն դիտիչին և հղման նախադիտմանը։ Փոքր պատկերները՝ R2 `thumbs/`, `storedThumb` (`app/data/image-thumb.server.ts`). նոր լայնություն = ամեն նկարի նոր փոխարկում (անվճար՝ ամսական 5000)։
- SEO կանոնները՝ `docs/ARCHITECTURE.md` «Որոնիչների համար (SEO)». նոր էջի վերնագիրը՝ `pageTitle()`-ով, նոր ցանկում բոլոր էջերի հղումները պետք է լինեն HTML-ում (`<a href>`, ոչ միայն կոճակ)։ Սրբավայրը որոնման մեջ է մտնում միայն բովանդակությամբ (`placeHasContent`)։
- Նկարով կիսվել՝ `app/components/story-editor.tsx`, `app/utils/story-render.ts`, ֆոները `public/story-bg/` (`scripts/make-story-backgrounds.py`). նոր ձևավորում՝ `STORY_DESIGNS`-ում իր `box`-ով։ `ShareButton`-ին `story` տալով նյութը կիսվում է նկարով։ R2 `stories/`՝ Mini App-ի ժամանակավոր նկարներ, 2 օր։
- Աղոթքի ձևավորման պարբերությունը ունի `prayer` (բուն աղոթք, ընթերցողին չի երևում)՝ աղոթքը նկարով կիսվելու համար վերցնել `prayerParagraphs(layout)`-ով։
- Աղոթքի ձևավորումը՝ `material_layouts` (migration 0050), `app/utils/prayer-layout.ts`. ձևավորում ունեցող աղոթքը էջում ցույց է տրվում `PrayerLayoutView`-ով՝ Telegram-ի տեքստի փոխարեն (մեդիան վերևում, ձայնի հետ տող առ տող ընդգծում չկա)։ Նոր իրավունք՝ `layout`։
- Տեսանյութերը ավտոմատ սեղմվում են (`scripts/optimize-videos.ts`, `video_optimizations`, migration 0049). Telegram-ի ֆայլերը՝ նույն բանալիով, բնօրինակը `originals/`-ում 14 օր։ `library_media`-ն վերագրելիս `size_bytes`/`mime_type`/`r2_etag`-ը վերցնել `video_optimizations`-ից (տես `wrangler-cloud-target.ts`)։ Նոր տեսանյութի աղբյուր ավելացնելիս՝ ավելացնել `findCandidates`-ում։
- Օգնության տեսանյութեր՝ `/ognutyun`, ադմին՝ `/admin/help` (նոր իրավունք `help`), R2 `help/`, `site_settings.help_videos`։ Նոր ֆունկցիա ավելացնելիս՝ վիդեո `scripts/video-guides/`-ով և տող `app/utils/help-videos.ts`-ում։
- «Որտեղ էիք կանգնել»՝ `utils/last-place.ts` (`rememberPlace`, `lastPlace`). նոր բաժին (օր.՝ Աստվածաշունչ) ավելացնելիս բավական է, որ նյութի էջի `article`-ը ունենա `data-highlight-material`, `data-highlight-path`, `data-highlight-title`, `data-section-name`։
- Migration 0048՝ `highlights.verse`, `saved_verses`-ը տեղափոխված է նշումների մեջ և այլևս չի գրվում (`/api/saved-verses`-ը գրում է `highlights`)։ `/notes` → `/saved?tab=notes`։
- Migration 0047՝ `highlights` (ընթերցողի նշումները, `account-links`-ում տեղափոխվում են)։ Նյութի էջի `article`-ը ունի `data-highlight-material`. տեքստը `.reading-body`-ում պետք է լինի, որ նշելը աշխատի։ Նոր ներկեր՝ `::highlight(user-mark)`, `user-question`։ `/api/church-points`՝ եկեղեցիների կոորդինատները։
- `OWNER_ACCOUNTS` (wrangler.jsonc vars, ստորակետով՝ Google էլ. հասցեներ և @Telegram username-ներ). այդ հաշիվները միշտ գլխավոր ադմին են (`admin.server.ts`)։ Առայժմ միայն staging-ում։
- Migration 0043՝ `liturgy_marks`, `user_settings` (sunday_prompt), `yearly_summaries`։ Գիշերային մաքրումը (`retention.server.ts`) փետրվարի 1-ից ջնջում է նախորդ տարվա `reading_log`-ը և `liturgy_marks`-ը՝ պահելով ամփոփումը։ Նոր cron՝ `7 9 * * SUN` (wrangler.jsonc)։
- Տիրոջ որոշում (2026-10-31). նոր մեկնաբանությունները կոդում և commit-ները՝ հայերեն, կարճ (CLAUDE.md)։
- Բառարանը՝ `app/utils/glossary.ts` (որոնում՝ դասական ուղղագրություն, վերջավորություններ, «յ»/«զ» նախդիր), `components/glossary-layer.tsx` (root-ում)։ Կարդալու տեքստը պետք է լինի `.reading-body`-ի մեջ, որ բառարանը աշխատի։
- Migration 0040՝ `place_submissions.source` ('telegram' | 'web') և `user_id`։ Կայքից եկած նկարները `photos_json`-ում `r2:submissions/…` են. `/admin/telegram-file/` և `placeFromSubmission`-ը աշխատում են երկուսի հետ, «Մերժել»-ը ջնջում է դրանք։ `addServant`/`setAccessPart`-ը այժմ `app/utils/place-answers.ts`-ում են։
- Migration 0039՝ `admin_access` (owner, permissions)։ `requireAdmin`-ը այժմ տալիս է `{ owner, permissions }`. `/admin`-ի համար՝ `requireOwner`, մնացածի համար՝ `requirePermission(..., "places" | "places-delete" | "people" | "psalms" | "copy")`։ Իրավունքների ցանկը՝ `app/utils/admin-permissions.ts`։ Առաջին ադմինը (ամենահինը) դարձավ գլխավոր. Cloudflare Access-ով մտնողը միշտ գլխավոր է։
- `PageHeader`-ի որոնման կոճակը առանց `onSearch`-ի այժմ փնտրում է հենց էջում (`PageFind`), ոչ թե տանում `/search`։
- Migration 0038՝ `place_blocklist` և `place_rejected`. հրապարակված տեղերի ցանկը (`listPlaces({ publishedOnly: true })`, `getPlace(..., { publishedOnly: true })`) միշտ բաց է թողնում սև ցուցակի անունները։ `/api/places-search?q=`՝ որոնման էջի համար։
- Նոր հասցեներ՝ `/psalms`, `/pray`, `/saints`, `/gospel`, `/daily`, `/questions`, `/post` (`material-path.ts`). Հին հայերեն հասցեները (`/saghmosner/22`, `/aghotkner/71-…`) և `pray_71`, `/materials/…`, `/categories/…` տանում են նորերին 301-ով։ Բոտի deep link՝ `psalms_22` (հինները էլ են աշխատում)։
- Հղման քարտերը (սաղմոս, համար, աղոթք, հարց) նկարվում են GitHub Actions-ում (`scripts/og-cards.ts`, `.github/workflows/og-cards.yml`) և պահվում R2-ում `og/v1/<հասցե>.jpg`. Worker-ը միայն տալիս է (`/og/card/...`), քանի որ մեկ քարտը ~1 վրկ CPU է։ «Կիսվել»-ը և «Պատճենել»-ը տալիս են միայն հղումը (`shareLink()`), պատկերը՝ նախադիտման քարտում։ og:url-ը էջի սեփական հասցեով է (staging-ը՝ staging)։
- media.apostolic.am-ը CORS չի տալիս. նկարի պիքսելներ կարդալու կամ տեսանյութից կադր վերցնելու համար՝ կայքի `/media/...` (`sameOriginMedia()`)։
- Telegram մուտքը բրաուզերում՝ `/auth/telegram/start` → oauth.telegram.org → `/auth/telegram`. աշխատում է միայն երբ բոտի domain-ը դրված է BotFather-ում (production՝ apostolic.am, staging-ի բոտին՝ staging.apostolic.am)։ Google հաշիվը կապելիս նրա տվյալները տեղափոխվում են Telegram հաշվին (`account_links`, migration 0027)։
- Հղման նախադիտման նկարներ՝ `public/og/<բաժին>.jpg` (`sectionImage()` `app/utils/seo.ts`-ում). նյութի սեփական նկարը (սուրբ, օր, տեսանյութ) առաջնային է։
- Ստորագիրը `PageShell`-ում `mt-auto`-ով է (main-ը `flex flex-col`)։
- «Կիսվել» կոճակը այլևս Telegram-ի հղում չի տալիս՝ միշտ կայքի էջն է (տիրոջ որոշում՝ ստացողը կարող է Telegram չունենալ)։ `/api/share-prepare`-ը այլևս չի օգտագործվում։
- Նոր աղյուսակ՝ `saved_verses` (migration 0026)։
- Էջերի բաժինները՝ `frosted-panel` + ոսկեգույն `h2` (տես `app/routes/about.tsx`). նոր տեքստային էջերը նույն ձևով։
- Սրբավայրեր՝ migrations 0028–0037 (`places`, `place_submissions`, `bot_place_drafts`, `place_visits`). Production-ի քարտեզը սկսում է դատարկ, լրացվում է ընթերցողների `/place` հայտերով (ադմին՝ `/admin/places`)։
- Բոտի հայտերը գալիս են Support խմբի «Սրբավայրեր» թեմա՝ `SUPPORT_TOPIC_PLACES: "88"` (`wrangler.jsonc`), թեման չկա՝ General։ Թողարկումից հետո `/admin`-ում «Կրկին կապել»՝ որ բոտի մենյուում հայտնվի `/place`։
- Գիշերային մաքրում՝ `app/data/retention.server.ts` (սևագրեր 1 օր, չուղարկված հայտեր 1 օր, մշակվածները 30 օր)։ Staging-ում `TEST_DATA_DAYS: "3"`՝ փորձնական տվյալները 3 օրից։
- Staging-ի գործիքներ (աշխատում են միայն `staging` ճյուղում)՝ `.github/workflows/staging-reset.yml` + `scripts/staging-reset.sql` (2 նյութ ամեն բաժնից, դատարկ քարտեզ, էջերի ստուգում), `.github/workflows/staging-osm-places.yml` (OSM-ից եկեղեցիներ)։ Գործարկվում են իրենց ֆայլը փոխելով։
- Նկարներին `reveal-img` դաս (և շրջանակին `reveal-frame`)՝ ամբողջական բեռնվելուց հետո են երևում (`app/app.css`, լսիչը՝ `root.tsx`)։ Նոր նկարներին նույնը։
- Էջերի սքելեթոնները՝ `app/components/page-skeleton.tsx` (ամեն էջ և բաժին իր ձևով). նոր էջ ավելացնելիս՝ այստեղ էլ ավելացնել։
- GitHub Actions-ի անվճար րոպեները (ամսական 2000) 2026-10-27-ին սպառվեցին. ամենաշատը ծախսում էին հղումների քարտերը (`og-cards.yml`, ամեն թողարկումից հետո 2 job) և սինքրոնիզացիան (`cloud-sync.yml`, staging-ի դատարկ job-ը նույնպես 1 րոպե)։ Հիմա՝ քարտերը միայն production-ի սինքրոնիզացիայից հետո, դիզայնի փոփոխությամբ կամ ձեռքով, մեկ job. սինքրոնիզացիան մեկ job, GitHub-ի պահուստային գործարկումը շաբաթական. թողարկման build-ը մեկ անգամ. QA-ն չի աշխատում միայն docs փոփոխությունների համար։ Նոր workflow ավելացնելիս՝ մեկ job, `paths` ֆիլտր, առանց matrix-ի դատարկ մասերի։
