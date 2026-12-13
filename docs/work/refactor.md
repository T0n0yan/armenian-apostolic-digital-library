# Մաքրում (refactor)

Կոդի մաքրում և բաժանում **առանց տեսքը կամ աշխատանքը փոխելու**։ Կանոնները՝ `CLAUDE.md` «Clean code»
(ֆայլը՝ առավելագույնը 200 տող)։ Աուդիտը՝ 2026-12-12։

Ինչպես ենք աշխատում. մեկ քայլ = մեկ փոքր ճյուղ `chore/refactor-…` `origin/main`-ից → `bash scripts/check.sh` →
staging → տերը ստուգում է → հաջորդ քայլ։ Պռոդ՝ միայն տիրոջ խոսքով։ Ավարտված քայլը նշել `[x]`, ամսաթվով և PR-ով։

⏸ — ֆայլը փոխված է անավարտ ճյուղում (`feat/spiritual-guide` կամ `staging`)։ Հիմա բաժանելը կբերի մեծ conflict-ներ,
ուստի սպասում է, մինչև «Կարգեր և վարքեր»-ը պռոդ գնա։

## Հիմա
- Բ6. `isLocalDevelopmentRequest`-ի մեռած կրկնօրինակը — `chore/local-dev-check`, staging
- Գ2. համաժամեցման կարգավորումներից գաղտնաբառը և Bridge սերվերի մնացորդները — `chore/cloud-import-secret`, staging
- `app/utils/prayer-layout.ts`-ի բաժանում — `chore/prayer-layout-split`, staging

## Հերթ

### Ա. Անվտանգության ցանց (միայն թեստեր, կայքը չի փոխվում)
- [ ] Ա1. `scripts/smoke.mjs`-ին ավելացնել `/psalms/1`, `/psalms/1/1`, `/search?q=…`, `/places`, `/ognutyun`, `/og/card/psalms/1`, մեդիայի `HEAD`, `/api/search-index`։ Նախ ձեռքով ստուգել staging-ի և պռոդի վրա (ձախողումը rollback է անում)
- [ ] Ա2. `tests/telegram-bridge.test.ts`-ը բաժանել `worker-integration.test.ts`-ի (կայքը) և `bridge-http.test.ts`-ի (հին Bridge-ը)՝ առանց թեստերը փոխելու (236 թեստ մնում է)
- [x] Ա3. Ինտեգրացիոն թեստ. մուտք (`/auth/telegram`, `/telegram/session`, `/auth/logout`)
- [x] Ա4. Ինտեգրացիոն թեստ. `/telegram/webhook` (սխալ secret → մերժում)
- [x] Ա5. Ինտեգրացիոն թեստ. `/api/reminders`, `/api/push`, `/api/highlights`, `/api/saved-verses`
- [x] Ա6. Ինտեգրացիոն թեստ. `/places/new` և ադմինի action առանց իրավունքի → 403
- [ ] Ա7. `qa-ui-smoke.mjs`. որոնում և պահել/հանել

### Բ. Կրկնությունների միավորում (վարքագիծը նույնն է)
- [ ] Բ1. `durationLabel` (`material-media.tsx`, `material-result-card.tsx`) ⏸
- [ ] Բ2. `formatWhen` (`reminder-button.tsx`, `reminder-indicator.tsx`) ⏸
- [ ] Բ3. Քարտեզի `currentTheme` (`visitor-map.tsx`, `places-map.tsx`) ⏸
- [x] Բ4. `useSignedIn` (`continue-reading.tsx`, `utils/place-visits.ts`)
- [x] Բ5. `constantTimeEqual`, `toHex`, `readCookie` → մեկ ֆայլ `app/auth/`-ում
- [x] Բ6. `isLocalDevelopmentRequest`. `admin.server.ts`-ինը ոչ մի տեղից չէր կանչվում (մեռած կոդ)՝ ջնջված։ Մնում է `telegram-user.server.ts`-ինը (տան Wi-Fi-ից հեռախոսով փորձելու համար). պռոդի build-ում այն միշտ `false` է
- [ ] Բ7. `yerevanDay` (4 տարբերակ) ⏸
- [x] Բ8. `MEDIA_DIRECT_FROM` var-ը (ամսաթիվը անցել է)

### Գ. Կապերի քանդում
- [~] Գ1. Որոնման վիճակագրության բանալին՝ առանձին `SEARCH_ANALYTICS_SECRET` (հինը fallback). secret-ը դնում է տերը
- [x] Գ2. `cloud-import`-ի համար `TELEGRAM_BRIDGE_SHARED_SECRET`-ը այլևս պետք չէ. `services/telegram-bridge/src/config.ts`-ից հանված են գաղտնաբառը և Bridge սերվերի 16 չօգտագործվող կարգավորումը, workflow-ներից՝ secret-ի տողը։ GitHub-ի `TELEGRAM_BRIDGE_SHARED_SECRET` secret-ը պռոդից հետո տերը կարող է ջնջել (Worker-ի համանուն secret-ը մնում է՝ որոնման վիճակագրության պահուստ)

### Դ. Ջնջումներ (միայն տիրոջ պատասխանից հետո, տես «Հարցեր»)
- [x] Դ1. Հին HTTP Bridge (`services/telegram-bridge/src/server.ts`, `app.ts`, `media-scheduler.ts`, `range.ts`, `search-index.ts`, `mock-adapter.ts`, `category-mapping.ts`, `app/data/telegram-bridge-config.server.ts`, `scripts/staging-preview.mjs`, `bridge:*` script-եր, Dockerfile-ի CMD)
- [x] Դ2. Անձնական չատ (մնում է, տիրոջ որոշում. կոդը մաքրված է) (`PRIVATE_CHAT_OPEN = false`)
- [x] Դ3. Հին D1 աղյուսակներ (`categories`, `telegram_*`, `sacred_*`)
- [x] Դ4. Հին լոգոների էսքիզներ (`design/logo/concept-*`, `emblem*`, `tree-of-life*`) և դրանց գեներատորները ջնջված են։ 5 ձեռքով script-երը մնում են (տե՛ս հարց 5)

### Ե. 200 տողից մեծ ֆայլերի բաժանում (55 ֆայլ)
Ամեն ֆայլը՝ առանձին քայլ։ Bridge-ի և չատի ֆայլերը չբաժանել, մինչև Դ1/Դ2-ի որոշումը (գուցե ջնջվեն)։
- [ ] `app/app.css` — 1193 ⏸
- [ ] `services/telegram-bridge/src/gramjs-adapter.ts` — 953
- [ ] `app/routes/search.tsx` — 920 ⏸
- [ ] `app/routes/category.tsx` — 720 ⏸
- [x] `app/components/private-chat.tsx` — 696 → 190 + `app/components/private-chat/`
- [ ] `app/data/place-intake.server.ts` — 639 ⏸
- [ ] `app/components/page-skeleton.tsx` — 636 ⏸
- [ ] `app/components/story-editor.tsx` — 612 ⏸
- [x] `shared/telegram-search.ts` — 590 → 16 + `shared/telegram-search/`
- [ ] `app/data/cloud-library.server.ts` — 577 ⏸
- [ ] `app/components/material-media.tsx` — 577 ⏸
- [x] `workers/chat-room.ts` — 574 → 194 + `workers/chat-room/`
- [ ] `app/components/highlight-layer.tsx` — 543
- [ ] `app/root.tsx` — 522 ⏸
- [ ] `app/components/material-result-card.tsx` — 507 ⏸
- [ ] `app/components/places-map.tsx` — 505
- [ ] `app/utils/story-render.ts` — 471
- [ ] `services/telegram-bridge/src/wrangler-cloud-target.ts` — 463
- [ ] `app/routes/admin-place.tsx` — 446 ⏸
- [ ] `app/routes/admin.tsx` — 438 ⏸
- [ ] `app/routes/admin-places.tsx` — 430 ⏸
- [x] `services/telegram-bridge/src/app.ts` — 416 (ջնջված, Դ1)
- [ ] `app/utils/video-dock.ts` — 400
- [ ] `app/routes/places.tsx` — 389 ⏸
- [ ] `workers/app.ts` — 387 ⏸
- [x] `app/utils/prayer-layout.ts` — 372 → 8 (մուտքի կետ) + `app/utils/prayer-layout/` 4 ֆայլ. հին/նոր կոդը համեմատված է 48 072 դեպքով, 0 տարբերություն
- [ ] `app/components/reminder-button.tsx` — 359 ⏸
- [ ] `app/auth/telegram-user.server.ts` — 356
- [ ] `app/routes/saved.tsx` — 353 ⏸
- [ ] `app/components/telegram-content.tsx` — 352 ⏸
- [ ] `app/data/telegram-bot-replies.server.ts` — 346 ⏸
- [ ] `app/components/site-nav.tsx` — 343 ⏸
- [ ] `services/telegram-bridge/src/cloud-sync.ts` — 342
- [ ] `app/components/prayer-layout-editor.tsx` — 337 ⏸
- [ ] `app/data/places.server.ts` — 323 ⏸
- [ ] `app/routes/material.tsx` — 314 ⏸
- [ ] `shared/telegram-bridge-contract.ts` — 313
- [ ] `app/components/psalm-read-along.tsx` — 306
- [ ] `app/routes/place-new.tsx` — 304 ⏸
- [ ] `app/data/reminders.server.ts` — 291
- [ ] `services/telegram-bridge/src/mock-adapter.ts` — 284
- [ ] `app/components/glossary-layer.tsx` — 276 ⏸
- [ ] `app/routes/admin-usage.tsx` — 271 ⏸
- [ ] `app/components/category-cards.tsx` — 251 ⏸
- [ ] `app/auth/admin.server.ts` — 243
- [ ] `app/components/reminder-alarm.tsx` — 232 ⏸
- [ ] `app/data/saved-materials.server.ts` — 228
- [x] `services/telegram-bridge/src/server.ts` — 223 (ջնջված, Դ1)
- [ ] `app/components/reading-calendar.tsx` — 218
- [ ] `app/components/visitor-map.tsx` — 212 ⏸
- [ ] `app/components/settings-panel.tsx` — 212 ⏸
- [ ] `app/components/page-layout.tsx` — 209 ⏸
- [ ] `app/routes/place.tsx` — 205 ⏸
- [ ] `app/components/install-prompt.tsx` — 204
- [ ] `app/components/candle-loader.tsx` — 203 ⏸

### Զ. CSS
- [ ] Զ1. `app/app.css`-ը (1193 տող) բաժանել ֆայլերի ըստ թեմայի (`app/styles/…`), դասերը և հերթականությունը նույնը ⏸
- [ ] Զ2. Չօգտագործվող CSS դասերը գտնել և հանել (ստուգել նաև դինամիկ դասերը)
- [ ] Զ3. ESLint `react-hooks` կանոնով (միայն զգուշացում). տիրոջ որոշմամբ

## Հարցեր տիրոջը
1. ✅ Պատասխան (2026-12-13). ոչ մի տեղ չի աշխատում → Դ1։ `mock-adapter.ts`-ը մնում է (թեստերի համար), `config.ts`-ը՝ անփոփոխ (cloud-import-ը կարդում է), VPS-ի `docker-compose`-ը՝ պահուստ։
2. ✅ Պատասխան. անձնական չատը (`/namak`) **մնում է**, տրամաբանությունը չփոխել, միայն մաքրել։
3. ✅ Պատասխան. ջնջել։ Պռոդում (Storage report, 2026-12-13) 8-ը դատարկ են, `categories`-ում 7 հին անուն → migration 0084։
4. ✅ Պատասխան. հին լոգոները ջնջել, մեր լոգոն աղավնին է։
5. ✅ Որոշում (2026-12-13). `set-bot-token.sh`, `set-cloudflare-token.sh`, `reindex-search.ts`, `prepare-speech.mjs`, `make-og-images.py`-ը մնում են. ոչ մի բան չեն խանգարում, պետք են հազվադեպ (token փոխելիս, որոնման կանոնը փոխելիս, նոր բաժնի նկար)։
6. Staging-ը և պռոդը նույն `VAPID_PUBLIC_KEY`-ն ունեն։ Առաջարկ. staging-ին առանձին բանալի (տերը է դնում Cloudflare-ում), ցածր առաջնահերթություն։

## Կարևոր մյուսների համար
- 2026-12-13. Պռոդում են. `workers/chat-room/`, `shared/telegram-search/` (ներմուծումները մնում են `shared/telegram-search`-ից),
  `app/components/private-chat/`, `app/auth/auth-helpers.ts`, `app/utils/use-signed-in.ts`։ Worker-ի ինտեգրացիոն թեստերի
  ընդհանուր մասը՝ `tests/worker-setup.ts` (`startWorker`, `applyMigrations`, `signIn`)։
- 2026-12-12. ամեն ֆայլի վերջում, որին դիպչում ենք, մեկնաբանություն «Ինչ է անում այս ֆայլը» (`CLAUDE.md` «Clean code»)։
- 2026-12-12. նոր կոդում ֆայլը՝ առավելագույնը 200 տող։ 200-ից մեծ ֆայլին տող մի ավելացրեք, նախ այն բաժանեք (`CLAUDE.md` «Clean code»)։

## Արված
- 2026-12-13 — Թեստեր. Ա4, Ա6, Ա3, Ա5 — [#278](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/278), Ա8 նամակի սերվեր — [#279](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/279)
- 2026-12-13 — Բ5 մուտքի օգնականներ — [#280](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/280), Բ4 `useSignedIn` — [#281](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/281), Բ8 `MEDIA_DIRECT_FROM` — [#282](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/282)
- 2026-12-13 — Դ2 նամակի էջի մաքրում — [#283](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/283), `workers/chat-room.ts` բաժանում — [#284](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/284)
- 2026-12-13 — `shared/telegram-search.ts` բաժանում (174 567 որոնում, 0 տարբերություն) — [#285](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/285)
- 2026-12-13 — Գ1. որոնման վիճակագրության առանձին բանալի `SEARCH_ANALYTICS_SECRET` — [#270](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/270)
- 2026-12-13 — Դ1. հին HTTP Bridge սերվերը ջնջված է — [#273](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/273)
- 2026-12-13 — Դ4. հին լոգոները ջնջված են — [#274](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/274)
- 2026-12-13 — Դ3. 9 հին D1 աղյուսակ ջնջված է (migration 0084) — [#276](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/276)
