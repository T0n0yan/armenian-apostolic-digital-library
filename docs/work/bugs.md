# Բագեր

## Հիմա
- Սրբավայրեր. անունների ուղղագրություն (0082) + միասնական կանոն `normalizePlaceName` (0083, 116 անուն) + դատարկ էջի բացատրություն — `fix/place-names`, staging։ Պռոդ՝ տիրոջ խոսքով

- Մատչելիություն (TalkBack/VoiceOver/ստեղնաշար) — `fix/a11y-screen-reader`, staging-ում է (2026-11-30), պատրաստ է production-ի։ Ստուգված է staging-ում ստեղնաշարով, accessibility tree-ով և axe-ով։ ⚑ Լուսավոր թեմայի `--faint`/`--gold` կոնտրաստը սպասում է տիրոջ որոշմանը։
- Պռոդի սխալների ցանկի ուղղումներ (`fix/client-errors`). ադմինի «Ավելացնել նկարներ»-ի `null.value` սխալը, հաշվիչը այլևս չի գրանցում թարմացումից հետո հին ֆայլի սխալը և օտար script-ների սխալները։ staging-ում է, սպասում է պռոդի։
- React Router 8.4 → 8.5.4 (2 բարձր վտանգի խոցելիություն. DoS առանց մուտքի, prototype pollution) — `fix/react-router-8.5`, staging։ Պռոդ՝ տիրոջ խոսքով

## Հերթ
- QA-ի `qa-ui-smoke.mjs` օգնության պատուհանի թեստը CI-ում երբեմն ձախողվում է (2026-11-21, 3 անգամից 2-ը). Tab-ով focus-ը դուրս է գալիս տեսանյութի ներկառուցված կոճակների վրա կամ Escape-ով չի փակվում։ Տեղում միշտ անցնում է. նույն օրը CI-ում թարմացվել էր mesa-ն։ Ավելացրեց «Նոր հնարավորություններ» չաթը։
- Telegram-ում Ղուկաս 4.31–41 գրառման տառասխալը ուղղում է տերը ինքը Telegram-ում (կայքը կթարմանա ինքնաբերաբար)։
- Story-ի 9:16 նկարով կիսվել (հրեշտակներ անկյուններում, ներքևում apostolic.am, «նկարով թե հղումով» հարց) — սպասում է դիզայնի համաձայնեցման։
- `fix/media-reuse-guard` (2026-11-12) main-ում չկա. «Փակել հանրային մեդիայի արտաքին ներդրումը» (`workers/app.ts`, թեստ, միայն կարդացող հաշվետվություն `scripts/media-reuse-report.mjs`)։ Ստուգել՝ դեռ պե՞տք է, թե արդեն այլ կերպ է լուծված. ճյուղը պահված է։

- Կայքի որոնում (Նոր հնարավորություններ չաթից, 2026-12-05, մյուս չաթի թեստով). «Հայր մեր»→26, «Հայր մեր որ յերկինս»→18, «Հայր մեր, որ»→41 արդյունք. կետադրությունն ու կարճ բառերը սխալ են բաժանվում, արտահայտությունը ճշգրիտ չի փնտրվում, չկա «3/26» և նախորդ/հաջորդ։ Ստուգել, ուղղել (նախ ճշգրիտ արտահայտություն, հետո բոլոր բառերը)։
## Արված
- 2026-12-12 — Բոտ. կայքում Telegram-ով մուտքը (`connected_website`) դատարկ «Հարց կամ առաջարկ» էր դառնում. հիմա՝ «Գրանցվածներ», ծառայողական նշանները թիմին չեն գնում ([PR #267](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/267))
- 2026-12-12 — Սրբավայրեր. «Փորձել կրկին»-ը արձագանքում է մերժված տեղորոշմանը (կոդեր 1/2/3, onchange, հրահանգներ ըստ սարքի). մարզերը՝ փակ ցուցակ (`regions` + trigger-ներ, dropdown), «Գ. Առինջ» → Կոտայք, Մելիքգյուղ → Արագածոտն։ Migrations 0080–0081, [PR #265](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/265)
- 2026-12-11 — Բոտ. նոր գրանցվածները (Telegram-ով մուտք, `write_access_allowed`) գնում են թիմի խմբի «Գրանցվածներ» բաժին (156), ոչ թե «Հարցեր և առաջարկներ», մարդը «Ստացանք ✅» չի ստանում։ `fix/registered-topic` → staging և production ([#264](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/264))
- 2026-12-03 — Պռոդի սխալների ցանկ. ադմինի նկարների դաշտի `null.value` սխալը, հաշվիչը չի գրանցում թարմացումից հետո հին ֆայլի և օտար script-ների սխալները ([#250](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/250))
- 2026-11-29 — GPT QA-ի (`docs/qa/GPT-REVIEW.md`, 2026-10-25) բոլոր 9 կետերը և «Մյուս ուղղումները» ստուգված են. արդեն main-ում են (`useSearchSubmit`, SW `v6` + `X-Offline-Public`, `sourceFileId`, retry 1/2/4/8/16, presence rate-limit, QA workflow)։ `fix/gpt-qa-review` ճյուղը պետք չէ։ Մնացած փոքր ռիսկեր՝ սառը որոնման ինդեքսը D1-ից, sync token-ի 401/403-ը առանձին չի դասակարգվում։
- 2026-11-25 — Մենյուի սալիկների կլորացումը 16 → 12px (տիրոջ խնդրանք, `fix/menu-tile-radius`)
- 2026-11-26 — Թռչնատառը այլևս չի երևում սովորական տառով, հետո փոխվում. զարդատառը բեռնվում է էջի հետ, բոլոր տառերը՝ ազատ պահին ([#239](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/239))
- 2026-11-25 — Որոնման մեջ սաղմոսները համարով են նաև հեռախոսում (համարը՝ ձայնագրության անունից), լատինատառ/այլ լեզվով որոնելիս ուղղված բառը գրվում է հենց դաշտում՝ «Ցույց ենք տալիս… Փնտրել հենց…» հուշման փոխարեն, ոչինչ չգտած որոնումը («saxmhu») բացվում է ամենամոտ բառով ([#238](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/238), `fix/search-best-guess`)

## Կարևոր մյուսների համար
- 2026-12-12 — `places.region` և `place_submissions.region`-ի առաջին մասը DB-ն ընդունում է միայն `regions.name`-ից (trigger-ներ, migration 0080)։ Գրելիս օգտագործեք `normalizeRegion`/`placeRegion` (`app/utils/place-regions.ts`), այլապես INSERT/UPDATE-ը կմերժվի։
- #230. liquid glass չկա. նոր UI-ում՝ `paper-card/panel/sheet`, `menu-tile`, `chip-on`, `border-edge`, `bg-surface` (`docs/DESIGN.md` բաժին 2), `backdrop-filter` չդնել։
- #228/#229. անվերջ (`infinite`) անիմացիա չդնել, մուտքի անիմացիաները՝ `backwards` (ոչ `both`), փայլը՝ միայն `opacity`/`transform`։ Ոլորման դիրքը հիշվում է պատմության քայլով. մենյուից էջը վերևից է, բաժնի դիրքի ամրացումը (`use-return-anchor`)՝ միայն «հետ»-ով կամ `PageHeader`-ի «←» հղումով (`state.back`)։ Կմախքի վերնագրին՝ `.page-skeleton-title` դաս։
- Cache-ի բանալում բովանդակության տարբերակ չկա (`X-Stored-Version` header, `workers/app.ts`). նոր գրառումից հետո առաջին ընթերցողը մեկ անգամ կարող է տեսնել նախորդ էջը, թարմը պատրաստվում է հետևում։ Ցանկերում բազայի հարցումները ցիկլում իրար հետևից մի արեք (`db.batch()` / `Promise.all`)։
- Media Session-ը (ծանուցման ▶/❚❚, անուն) կառավարում է `app/utils/background-playback.ts`-ը. նոր նվագարկիչին բավական է `aria-label`։
- Տեսանյութի վերջին դիտած տեղը՝ `app/utils/video-position.ts` (localStorage)։ `togglePip`/`pipSupported`-ը հանված են։
- Կարճ ծանուցում ցանկացած տեղից՝ `showNotice(text)` (`app/utils/notice.ts`). `copyText()`-ը վերադարձնում է boolean, `shareLink()`-ը՝ նաև `"failed"`։ Նոր գործողություն գրելիս հաջողությունը ցույց տալ միայն `response.ok`-ից հետո։
- #163-ը թողարկված է։ Yandex-ի հաստատման ֆայլը պետք է պահել public-ում. `.html` հասցեի անմիջական HTTP 200-ը ստուգվում է QA-ում։ Չատը տիրոջ պահանջով անփոփոխ է։
- #163-ում օգնությունը միայն ընթերցողի ընտրությամբ է բացվում։ Հանրային cache-ի զուգահեռ հարցումները միավորվում են մեկ worker-ի և բազայի ներսում. անձնական տվյալների cache-ի սահմանները չեն փոխվել։
- Էջի loader-ը `.data` հարցման համար (կայքի ներսում նավարկելիս) ընթերցողին **չի կարդում** (`isPageDataRequest`). անձնական նոր դաշտ ավելացնելիս՝ `loadMaterialPersonal` / `loadCategoryPersonal`-ում (`/api/personal`), ոչ թե loader-ի ընդհանուր մասում, այլապես մեկի տվյալը cache-ով կհասնի մյուսին (թեստը կընկնի)։
- Տեսանյութերի սեղմման կանոնները՝ `shared/video-optimize.ts` (`VIDEO_PROFILE`)։ Փոխելիս արդեն սեղմվածները նորից կսեղմվեն միայն եթե բնօրինակը դեռ կա. 2026-11-08-ից բնօրինակները R2-ում չեն պահվում (Telegram-ինը մնում է Telegram-ում)։ Ձեռքով՝ Actions → Cloud sync → `video_only`, `video_limit`։
- Edge cache-ի բանալին՝ հասցե + `contentVersion` + Երևանի օր + build-ի տարբերակ (`workers/app.ts`)։ Գրադարանի էջերը 24 ժամ պահվում են և տրվում անմիջապես (stale-while-revalidate)։ Եթե էջը ցույց է տալիս մի բան, որը չի կախված գրառումներից կամ օրվանից (օր.՝ սրբավայրեր), այն մի դարձրեք `keepStale`։ Ամեն պատասխանում՝ `Server-Timing: edge;desc="hit|stale|miss|bypass"`։
- Deploy-ից հետո `scripts/smoke.mjs`. ձախողվելիս Worker-ը ինքն է վերադառնում նախորդ տարբերակին. migrations-ը միայն ավելացնող։
- Ձայնագրությունը `preload="none"` է (`material-media.tsx`). տևողությունը Telegram-ի տվյալից։ Ներածությունը օրը մեկ (`library-loader-day`)։
- Սրբավայրի փոքր նկար՝ `placeThumbUrl(key, 160|320)`. մեծ նկար՝ միայն էջում/պատկերասրահում։
- Բրաուզերի սխալները՝ `/admin/usage` → «Սխալներ ընթերցողների մոտ» (`client_errors`, migration 0051)։
- `lockScroll()` (`utils/scroll-lock.ts`) այժմ վերականգնում է միայն իր փոխած հատկությունները. նախկինում ամբողջ `<html>`-ի `style`-ը հետ դնելով ջնջում էր մենյուում փոխված `--reading-size`-ը։ `<html>`/`<body>`-ի inline ոճը ամբողջությամբ մի վերագրեք։
- Տեղորոշման սխալի բլոկը՝ `components/location-help.tsx` (`LocationHelp`). նոր տեղ, որտեղ դիրք է պետք, օգտագործեք այն։
- `<video>`-ին մի տվեք միայն `aspect-ratio` + `w-auto`. iPhone-ի Safari-ն մինչև բեռնվելը նրան 300×150 է դարձնում։ Տվեք շրջանակ (`div`) կոնկրետ բարձրությամբ, տեսանյութը՝ `absolute size-full object-contain`։
- Նկար վերբեռնելիս՝ `toWebp()` (`app/utils/image-webp.ts`). բրաուզերում WebP ≤1920px։ Worker-ում փոխարկել չենք կարող (անվճար պլանի CPU)։ Բոտից եկած նկարները JPEG են մնում, մինչև ադմինը սեղմի «Դարձնել WebP»։
- Cron-ը հիմա միայն գիշերային է (`17 0 * * *`)։ Սինքը և հիշեցումները ժամանակացույց են դնում `CLOCK` Durable Object-ի alarm-ով (`workers/clock.ts`)։ Production-ում `SYNC_ON_POSTS=1`. webhook-ը նոր գրառումից հետո սինք է պլանավորում 15 րոպե հետո։ Webhook-ը հիմա ստանում է նաև `edited_message` (գիշերային cron-ը ինքն է թարմացնում)։
- `reminders.channel` ('push' | 'calendar'), migration 0030։ Օրացույցով հիշեցումները սերվերը չի ուղարկում։
- Migration 0031՝ ինդեքս `library_materials(updated_at)`-ի վրա. `contentVersion`-ը (root loader) դրանից է հաշվում։ Վերնագրերի ինդեքսը՝ `/api/search-index?v=…`։ Service worker v5-ը պահում է էջերի տվյալները ըստ այդ տարբերակի. նոր նյութից հետո (մինչև 5 րոպե edge cache) հեռախոսները նորից են բերում։
- Ամսաթվերի համար `toLocaleString("hy-AM")` մի օգտագործեք (որոշ հեռախոսներում «M10» է). `app/utils/armenian-date.ts`-ի `formatDayMonth`, `formatClock`, `formatYerevanDateTime`։
- Workers Free-ում հարցման CPU-ն 10 մվ է. ծանր հաշվարկը տեղափոխեք D1 SQL կամ հեռախոս։
- Telegram-ում «փակ» թեման նշանակում է միայն, որ գրում են ադմինները. կայքում դա ընթերցողներին ցույց չի տրվում (միայն «թաքցված»-ն է նշվում)։
- MediaError code 4-ը Android WebView-ում հաճախ նշանակում է «ֆայլը չհասավ», ոչ թե ձևաչափ։
- Քարտեզի ուրվագիծը `clip-path`-ով մի տվեք. այն կտրում է նաև մկնիկի/մատի event-ները, ու ուրվագծից դուրս drag չի աշխատում։ Օգտագործեք CSS `mask` (`app/components/places-map.tsx`-ի `clip()`)՝ երևույթը նույնն է, բայց ամբողջ ուղղանկյունը մնում է ինտերակտիվ։
- Ամբողջ էկրանով նկար (lightbox) ցույց տալիս՝ `display:grid`-ով մի կենտրոնացրեք. percentage `max-height:100%`-ը auto grid-track-ում չի գործում ու բարձր նկարը արտահոսում է (կտրվում վերևից)։ Օգտագործեք `flex` + `object-contain` (`app/components/photo-gallery.tsx`)։
- `aspect-ratio`-ով տարրին `min-height` տալիս այն դառնում է նաև նվազագույն լայնություն (min-height × ratio)։ Grid/flex-ի մեջ ծնողին տվեք `min-width: 0` (կամ `grid-cols-[minmax(0,1fr)]`), այլապես նեղ էկրանին էջը լայնանում է ու աջից կպչում պատին։
- Նկարի շրջանակին, որը բեռնվում է, միշտ տվեք կայուն բարձրություն (և նվազագույն լայնություն), որ նկարը գալիս էջը չցատկի։
