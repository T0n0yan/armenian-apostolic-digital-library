# Ինտեգրացիաներ

## Հիմա
Մաքրված է 2026-11-28/29-ին. WebStorm/macOS տեղական գործարկումը պետք չէ (տիրոջ որոշում, 11-29, `docs/qa/WEBSTORM-LOCAL.md`-ը հնացած է). անվճար պլանի վահանակը (`/admin/usage`) և սրբավայրերի քարտեզը արդեն production-ում են։

## Հերթ
- Կայքի հարցերը (/church/questions) նաև email-ով (contact@ / info@ / support@). կայքը նամակ ուղարկել դեռ չի կարող. պետք է Cloudflare Email Routing (տերը վահանակում) և `send_email` կապ worker-ում։ Telegram-ի «Հարցեր հոգևորականին» թեման արդեն արված է (`feat/spiritual-guide`, 2026-12-17)։ Ավելացրեց «Նոր հնարավորություններ» չաթը։
1. Telegram խմբի կարգավորումներ՝ անդամների ցուցակ, slow mode, հակասպամ (թեմաներն արդեն փակ են)։
2. BotFather (production բոտ)՝ անուն, about, description, նկար։ Ամեն փոփոխությունից առաջ հարցնել տիրոջը։ Նոր անունը՝ **Apostolic.am**, նկարագրություն՝ «Հայաստանյայց Առաքելական Սուրբ Եկեղեցի» (տիրոջ որոշում, 2026-11-17)։
3. Բոտի հրամաններ /today, /saved՝ համաձայնեցնել «Նոր հնարավորություններ»-ի նոր հասցեների (`/psalms/…`) հետ։
4. Նորությունների ալիք (channel)՝ թարմացումներ և ուսուցողական կարճ վիդեոներ. հղումը՝ «Կապ» էջում, /help-ում, ամրացված ողջույնում։
5. Տիրոջ Telegram հաշիվը և dav.tonoyan.90@gmail.com-ը production-ում ադմին դարձնել (/admin → «Կայքի ադմիններ», t0n0yan.contact@gmail.com-ով մտած)։
6. Անդամների «բաց» թեմա (նկար/գրառում)՝ մնացած թեմաները փակ են։ Կոդ՝ այդ թեման չպետք է հայտնվի կայքում որպես բաժին (bridge-ը բոլոր թեմաները բերում է, `isNavigableCategory`)։ Անել թեման ստեղծելուց առաջ, staging-ում։ Նպատակը՝ սրբավայրերի քարտեզ (քարտեզը «Նոր հնարավորություններ»-ի հերթում է, ավելի ուշ)։
7. `/admin/usage`-ի իրական թվերի համար՝ Cloudflare-ում առանձին Account Analytics Read token և Worker-ի գաղտնիքներ `CF_ANALYTICS_ACCOUNT_ID`, `CF_ANALYTICS_TOKEN` (պռոդ, ըստ ցանկության՝ staging)։ Տերը մուտքագրում է ինքը (ավելացրեց «Նոր հնարավորություններ»-ը, 2026-10-31)։
9. **AI ռոբոտներ, տիրոջ որոշում (2026-11-29). թույլ տալ ընտրովի, Gemini-ին՝ նույնպես։** Cloudflare-ի «Block AI bots»-ը հիմա robots.txt-ում արգելում է բոլորին։ Թույլ տալ (պատասխանում և հղում են տալիս)՝ `Google-Extended` (Gemini), `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Claude-SearchBot`, `Claude-User`։ Արգելված թողնել (միայն ուսուցման համար են հավաքում)՝ `GPTBot`, `ClaudeBot`, `CCBot`, `Bytespider`, `meta-externalagent`, `Applebot-Extended`, `Amazonbot`, `cohere-ai` և այլն։ Տերը փոխում է ինքը Cloudflare dashboard-ում (apostolic.am → AI Crawl Control → Crawlers, ամեն մեկի համար Allow/Block)։ Հետո ստուգել `https://apostolic.am/robots.txt`-ը։ Կոդ չի պահանջվում։

## Արված
- 2026-12-13 — IndexNow. նոր էջերը ավտոմատ Bing/Yandex-ին (`scripts/indexnow.ts`, `indexnow.yml`, պռոդի Deploy-ից և Cloud sync-ից հետո) — [#275](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/275)
- 2026-12-13 — Google Search Console. apostolic.am-ը և sitemap-ը ավելացված են (տերը)։
- 2026-10-23 — Բոտը գլխավոր խմբում ադմին է (Pin messages, Allow Groups-ը հետո անջատված)։ Ողջույնը նկարով և կոճակներով («Բացել Telegram-ում», «Բացել բրաուզերում», «Կապ մեզ հետ») հրապարակվեց և ամրացվեց առանց ծանուցման. տեքստը խմբագրվում է /admin → «Ողջույն խմբում» (`site_settings.group_welcome`) ([#36](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/36), [#39](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/39))։ Խմբի նկարագրությունը թարմացված է։
- 2026-10-23 — Տիրոջ ցուցակը՝ օրվա ընթերցման նկարում միայն ենթավերնագիրը (չկա՝ ընթերցումները), «Լսել», հավելվածի լրիվ անունը, թռչնագրի նախաբեռնում, կարգավորումները մեկ տողով, footer-ի տարածություն, Կապ էջի հասցեի պատճենում, նոր աղավնի ամենուր (`scripts/build-brand-assets.py`) ([#28](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/28))։ «Բագեր» և «Նոր հնարավորություններ» չաթերը փակված էին, արվեց այստեղ։
- 2026-10-23 — Սփորթ բոտով՝ /support, /contact → փակ Support խումբ (թեմաներ՝ Տեխնիկական 2, Հարցեր և առաջարկներ 7), ադմինի Reply-ը → օգտատիրոջը. staging-ում ստուգեց տերը ([#26](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/26))։
- 2026-10-23 — BotFather՝ «Գրադարան» menu button և Main Mini App → https://apostolic.am։
- 2026-10-23 — Support խումբը ստեղծված է (տերը)՝ Topics միացված, երկու բոտն էլ ադմին են (Delete messages, Manage topics)։
- 2026-10-23 — BotFather `/setdomain`՝ staging բոտ → staging.apostolic.am, @armenian_apostolic_church_bot → apostolic.am. Telegram-ով մուտքը աշխատում է երկու կայքում էլ։

## Կարևոր մյուսների համար
- 2026-12-13 — IndexNow-ի բանալին՝ `public/b2abc6515003d829feade99dabf0c584.txt` (գաղտնի չէ)։ Այն մի ջնջեք և մի վերանվանեք, այլապես Bing/Yandex-ը կմերժեն։
- 2026-10-28 — Տիրոջ նոր պահանջը՝ հաշվիչների ակտիվացումը հետաձգել։ Ենթակառուցվածքային/production յուրաքանչյուր քայլից առաջ ներկայացնել կոնկրետ առաջարկը և սպասել տիրոջ ընտրությանը։ WebStorm local ուղեցույց՝ [WEBSTORM-LOCAL.md](../qa/WEBSTORM-LOCAL.md)։ Cloud-ում development սերվերը ստուգված է՝ գլխավոր/բաժին/նյութ HTTP 200, սակայն օգտագործողի համակարգչի գործարկումը դեռ չի ստուգվել։
- 2026-10-28 — Անվճար պլանի աշխատանքի ամբողջ հանձնման փաստաթուղթը՝ [FREE-TIER-REVIEW.md](../qa/FREE-TIER-REVIEW.md)։ Նոր `/admin/usage` և `/admin/media-inventory` էջերը միայն owner-ին են։ Analytics-ի համար առանձին Worker secret է պետք. թվերը դեռ live չեն ստուգվել։ Backup workflow-ը առանց կարգավորման բաց է թողնվում։
- Խմբի բոլոր թեմաները փակ են. «փակ» նշանակում է միայն «գրում են ադմինները», կայքում այն ցույց տալ պետք չէ։
- Փոստը Zoho Mail-ում է. info@, contact@, support@ մեկ փոստարկղի alias-ներ են։ Կոդում՝ `app/utils/contact.ts` (`INFO_EMAIL`, `CONTACT_EMAIL`, `SUPPORT_EMAIL`)։
- Բոտի պատասխանները՝ `app/data/telegram-bot-replies.server.ts` (/start, /help, deep link-եր՝ `saghmosner_22`)։ Deep link-երը փոխելիս՝ հին ձևը թողնել աշխատող։
- Support խումբ՝ `SUPPORT_CHAT_ID` և թեմաները `wrangler.jsonc`-ում. երկու բոտն էլ այնտեղ ադմին են, ամեն մեկը փոխանցում է միայն իր հաղորդագրությունների reply-ները։ Բոտին գրված ցանկացած ոչ-հրաման նամակ գնում է Support խումբ։
- Պատկերակները՝ `design/logo/dove/source.webp` → `python3 scripts/build-brand-assets.py`. փոխելիս բարձրացնել `?v=` համարը (`app/root.tsx`, `manifest.webmanifest`, `app/utils/seo.ts`)։
- Կիսվելու նկարները նկարում է `og-cards.yml`-ը deploy-ից հետո. դիզայնը փոխելիս բարձրացնել `OG_CARD_LAYOUT`-ը։
- Քարտեզը՝ Leaflet + OpenStreetMap, միայն Հայաստանը (`app/utils/armenia-border.ts`, OSM-ից, պարզեցված). սահմանից դուրսը ծածկված է։ Գծանկարների prompt-ը՝ `DRAWING_PROMPT` (`app/routes/admin-place.tsx`)։
- Խմբում ծանուցում չուղարկել. ամրացնել առանց «Notify all members», գրել «Send without sound»-ով։
