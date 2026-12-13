# Մաքրում (refactor)

Կոդի մաքրում և բաժանում **առանց տեսքը կամ աշխատանքը փոխելու**։ Կանոնները՝ `CLAUDE.md` «Clean code»
(ֆայլը՝ առավելագույնը 200 տող)։ Աուդիտը՝ 2026-12-12։

Ինչպես ենք աշխատում. մեկ քայլ = մեկ փոքր ճյուղ `chore/refactor-…` `origin/main`-ից → `bash scripts/check.sh` →
staging → տերը ստուգում է → հաջորդ քայլ։ Պռոդ՝ միայն տիրոջ խոսքով։ Ավարտված քայլը նշել `[x]`, ամսաթվով և PR-ով։

⏸ — ֆայլը փոխված է անավարտ ճյուղում (`feat/spiritual-guide` կամ `staging`)։ Հիմա բաժանելը կբերի մեծ conflict-ներ,
ուստի սպասում է, մինչև «Կարգեր և վարքեր»-ը պռոդ գնա։

## Հիմա
- Դ2. նամակի կոդի մաքրում — `chore/namak-tidy`, staging
- Ա8. չատի սերվերի թեստ — `chore/chat-room-test`, staging
- `workers/chat-room.ts`-ի բաժանում — `chore/chat-room-split`, staging
- Բ5. մուտքի օգնականները մեկ տեղում — `chore/auth-helpers`, staging
- Բ8. `MEDIA_DIRECT_FROM`-ի հեռացում — `chore/media-direct-from`, staging
- Բ4. `useSignedIn` մեկ տեղում — `chore/use-signed-in`, staging
- Ա4. webhook-ի թեստ — `chore/webhook-test`, staging
- Ա6. իրավունքների թեստ — `chore/permission-test` (Ա4-ի շարունակությունը), staging
- Ա3. մուտքի/ելքի թեստ — `chore/auth-test` (Ա6-ի շարունակությունը), staging
- Ա5. անձնական API-ների թեստ — `chore/api-test` (Ա3-ի շարունակությունը), staging
- `shared/telegram-search.ts`-ի բաժանում — `chore/search-split`, staging

## Հերթ

### Ա. Անվտանգության ցանց (միայն թեստեր, կայքը չի փոխվում)
- [x] Ա1. `scripts/smoke.mjs`. սաղմոսի համարը, հղման քարտը (og:image), որոնումը, `/places`, `/ognutyun`, `/api/search-index` (հասցեները՝ էջերից, staging-ում `/psalms/1` չկա). մեդիան չի ստուգվում՝ այն գալիս է CDN-ից, ոչ թե Worker-ից, և նրա ձախողումը սխալ rollback կաներ
- [ ] Ա2. `tests/telegram-bridge.test.ts`-ը բաժանել `worker-integration.test.ts`-ի (կայքը) և `bridge-http.test.ts`-ի (հին Bridge-ը)՝ առանց թեստերը փոխելու (236 թեստ մնում է)
- [x] Ա3. Ինտեգրացիոն թեստ. մուտք (`/auth/telegram`, `/telegram/session`, `/auth/logout`)՝ `tests/worker-auth.test.ts`
- [x] Ա4. Ինտեգրացիոն թեստ. `/telegram/webhook` (սխալ secret → մերժում)՝ `tests/worker-webhook.test.ts`. ընդհանուր մասը՝ `tests/worker-setup.ts` (Ա3, Ա5, Ա6-ի համար էլ)
- [x] Ա5. Ինտեգրացիոն թեստ. `/api/reminders`, `/api/push`, `/api/highlights`, `/api/saved-verses`՝ `tests/worker-personal-api.test.ts` (հյուր, ուրիշ կայք, մեկը չի տեսնում/ջնջում մյուսի տվյալները)
- [x] Ա6. Ինտեգրացիոն թեստ. `/places/new` և ադմինի action առանց իրավունքի → 403՝ `tests/worker-permissions.test.ts` (հյուր, ընթերցող, ադմին առանց «places-delete»-ի, ուրիշ կայքից)
- [ ] Ա7. `qa-ui-smoke.mjs`. որոնում և պահել/հանել
- [x] Ա8. `ChatRoom` Durable Object-ի Miniflare թեստ (`tests/chat-room.test.ts`, 7 թեստ)՝ `workers/chat-room.ts`-ը բաժանելուց առաջ

### Բ. Կրկնությունների միավորում (վարքագիծը նույնն է)
- [ ] Բ1. `durationLabel` (`material-media.tsx`, `material-result-card.tsx`) ⏸
- [ ] Բ2. `formatWhen` (`reminder-button.tsx`, `reminder-indicator.tsx`) ⏸
- [ ] Բ3. Քարտեզի `currentTheme` (`visitor-map.tsx`, `places-map.tsx`) ⏸
- [ ] Բ4. `useSignedIn` (`continue-reading.tsx`, `utils/place-visits.ts`)
- [x] Բ5. `constantTimeEqual`, `toHex`, `readCookie` → `app/auth/auth-helpers.ts` (+ թեստ `tests/auth-helpers.test.ts`)
- [x] Բ4. `useSignedIn` (`continue-reading.tsx`, `utils/place-visits.ts`) → `app/utils/use-signed-in.ts`
- [ ] Բ5. `constantTimeEqual`, `toHex`, `readCookie` → մեկ ֆայլ `app/auth/`-ում
- [ ] Բ6. `isLocalDevelopmentRequest` (երկու տարբերակ, նախ համեմատել տող առ տող, պահել ավելի խիստը)
- [ ] Բ7. `yerevanDay` (4 տարբերակ) ⏸
- [x] Բ8. `MEDIA_DIRECT_FROM` var-ը (ամսաթիվը անցել է) հանված է `wrangler.jsonc`-ից և `media-url.server.ts`-ից. նկարները առաջվա պես media.apostolic.am-ից

### Գ. Կապերի քանդում
- [~] Գ1. Որոնման վիճակագրության բանալին՝ առանձին `SEARCH_ANALYTICS_SECRET` (հինը fallback). secret-ը դնում է տերը
- [ ] Գ2. `cloud-import`-ի համար `TELEGRAM_BRIDGE_SHARED_SECRET`-ը ոչ պարտադիր

### Դ. Ջնջումներ (միայն տիրոջ պատասխանից հետո, տես «Հարցեր»)
- [x] Դ1. Հին HTTP Bridge (`services/telegram-bridge/src/server.ts`, `app.ts`, `media-scheduler.ts`, `range.ts`, `search-index.ts`, `mock-adapter.ts`, `category-mapping.ts`, `app/data/telegram-bridge-config.server.ts`, `scripts/staging-preview.mjs`, `bridge:*` script-եր, Dockerfile-ի CMD)
- [~] Դ2. Անձնական չատը **մնում է** (տիրոջ որոշում). միայն մաքրում, տրամաբանությունը նույնը։ `private-chat.tsx`-ը բաժանված է։ Մնում է `workers/chat-room.ts`-ը՝ նախ Miniflare թեստ (Ա8), հետո բաժանում
- [x] Դ3. Հին D1 աղյուսակներ (`categories`, `telegram_*`, `sacred_*`)
- [x] Դ4. Հին լոգոների էսքիզներ (`design/logo/concept-*`, `emblem*`, `tree-of-life*`) և դրանց գեներատորները ջնջված են։ 5 ձեռքով script-երը մնում են (տե՛ս հարց 5)

### Ե. 200 տողից մեծ ֆայլերի բաժանում (55 ֆայլ)
Ամեն ֆայլը՝ առանձին քայլ։ Bridge-ի և չատի ֆայլերը չբաժանել, մինչև Դ1/Դ2-ի որոշումը (գուցե ջնջվեն)։
- [ ] `app/app.css` — 1193 ⏸
- [ ] `services/telegram-bridge/src/gramjs-adapter.ts` — 953
- [ ] `app/routes/search.tsx` — 920 ⏸
- [ ] `app/routes/category.tsx` — 720 ⏸
- [x] `app/components/private-chat.tsx` — 696 → 190 (+13 ֆայլ `app/components/private-chat/`-ում)
- [ ] `app/data/place-intake.server.ts` — 639 ⏸
- [ ] `app/components/page-skeleton.tsx` — 636 ⏸
- [ ] `app/components/story-editor.tsx` — 612 ⏸
- [x] `shared/telegram-search.ts` — 590 → 16 (մուտքի կետ) + `shared/telegram-search/` 5 ֆայլ. հին և նոր կոդը համեմատված է 174 567 որոնումով, 0 տարբերություն
- [ ] `app/data/cloud-library.server.ts` — 577 ⏸
- [ ] `app/components/material-media.tsx` — 577 ⏸
- [x] `workers/chat-room.ts` — 574 → 194 + `workers/chat-room/` 7 ֆայլ (SQL-ը նույնն է). նոր թեստ՝ Telegram ծանուցումներ (`tests/chat-room-notify.test.ts`), որ անցնում է և՛ հին, և՛ նոր կոդով
- [ ] `app/components/highlight-layer.tsx` — 543
- [ ] `app/root.tsx` — 522 ⏸
- [ ] `app/components/material-result-card.tsx` — 507 ⏸
- [ ] `app/components/places-map.tsx` — 505
- [ ] `app/utils/story-render.ts` — 471
- [ ] `services/telegram-bridge/src/wrangler-cloud-target.ts` — 463
- [ ] `app/routes/admin-place.tsx` — 446 ⏸
- [ ] `app/routes/admin.tsx` — 438 ⏸
- [ ] `app/routes/admin-places.tsx` — 430 ⏸
- [x] `services/telegram-bridge/src/app.ts` — ջնջված (Դ1)
- [ ] `app/utils/video-dock.ts` — 400
- [ ] `app/routes/places.tsx` — 389 ⏸
- [ ] `workers/app.ts` — 387 ⏸
- [ ] `app/utils/prayer-layout.ts` — 372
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
- [x] `services/telegram-bridge/src/server.ts` — ջնջված (Դ1)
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
- 2026-12-12. ամեն ֆայլի վերջում, որին դիպչում ենք, մեկնաբանություն «Ինչ է անում այս ֆայլը» (`CLAUDE.md` «Clean code»)։
- 2026-12-12. նոր կոդում ֆայլը՝ առավելագույնը 200 տող։ 200-ից մեծ ֆայլին տող մի ավելացրեք, նախ այն բաժանեք (`CLAUDE.md` «Clean code»)։

## Արված
- 2026-12-12 — Ա1. smoke-ի ընդլայնում (`chore/refactor-smoke`)
- 2026-12-12 — Քայլ 0. «Clean code» կանոն և այս ցանկը (#269)
- 2026-12-13 — Գ1. որոնման վիճակագրության առանձին բանալի `SEARCH_ANALYTICS_SECRET` — [#270](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/270)
- 2026-12-13 — Դ1. հին HTTP Bridge սերվերը ջնջված է — [#273](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/273)
- 2026-12-13 — Դ4. հին լոգոները ջնջված են — [#274](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/274)
- 2026-12-13 — Դ3. 9 հին D1 աղյուսակ ջնջված է (migration 0084) — [#276](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/276)
