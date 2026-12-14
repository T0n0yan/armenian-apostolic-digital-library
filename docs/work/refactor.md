# Մաքրում (refactor)

Կոդի մաքրում և բաժանում **առանց տեսքը կամ աշխատանքը փոխելու**։ Կանոնները՝ `CLAUDE.md` «Clean code»
(ֆայլը՝ առավելագույնը 200 տող)։ Աուդիտը՝ 2026-12-12։

Ինչպես ենք աշխատում. մեկ քայլ = մեկ փոքր ճյուղ `chore/refactor-…` `origin/main`-ից → `bash scripts/check.sh` →
staging → տերը ստուգում է → հաջորդ քայլ։ Պռոդ՝ միայն տիրոջ խոսքով։ Ավարտված քայլը նշել `[x]`, ամսաթվով և PR-ով։

⏸ — ֆայլը փոխված է անավարտ ճյուղում (`feat/spiritual-guide` կամ `staging`)։ Հիմա բաժանելը կբերի մեծ conflict-ներ,
ուստի սպասում է, մինչև «Կարգեր և վարքեր»-ը պռոդ գնա։ Ստուգված 2026-12-13. ⏸-ը հանվել է այն ֆայլերից, որոնք ոչ անավարտ ճյուղերում, ոչ `staging`-ում փոխված չեն։ Սկսելուց առաջ նորից ստուգել. `git diff --quiet origin/main...origin/staging -- <ֆայլ>` (և նույնը `feat/spiritual-guide`-ի համար)։

## Հիմա
- `app/routes/places.tsx`-ի բաժանում (392 → 140 + `app/components/places/` 4 մաս), ճյուղ `chore/places-route-split`

## Հաջորդ չատի համար (հանձնում, 2026-12-14)
Վիճակը (2026-12-14). պռոդում են մաքրման բոլոր քայլերը մինչև #318, ինչպես նաև տիրոջ խնդրանքով 4 ուղղում
(#314, #319, #320, #321)։ Staging-ում մաքրման անավարտ ճյուղ **չկա**։ Սկսելուց առաջ ամեն ֆայլի համար ստուգել
`git diff --quiet origin/main...origin/<ճյուղ> -- <ֆայլ>` (`staging`, `feat/spiritual-guide`, `feat/church-vessels-3d`)։

**Ինչ մնաց, այս հերթով**.
1. `app/routes/places.tsx` (≈390 տող). JSX-ը բաժանել բաղադրիչների `app/components/places/`-ում (վերևի գոտի և ֆիլտրեր,
   «Իմ մոտակայքում», մոտակա ցանկ, մարզերի ցանկ). route-ում մնում են loader/meta/state-ը։ Ապացույց՝ Playwright-ով
   staging-ի էջի նկարներ առաջ/հետո (լույս/մութ, հեռախոս/համակարգիչ) + jsdom համեմատություն։
2. `app/components/highlight-layer.tsx` (543). ամենազգայունը (ընդգծումներ, նշումներ). նախ jsdom-ով սցենարներ, հետո բաժանել hook-երի։
3. Ա7 (`qa-ui-smoke.mjs`-ին որոնում և պահել/հանել)՝ Ա1-ի նման, նախ ձեռքով ստուգել staging-ում։
4. Արագություն (Phase 3, տիրոջ նախկին ցանկությունները, ամեն մեկը՝ նախ նկարագրել տիրոջը).
   - `/places`-ը առանց ինտերնետի (service worker-ի cache) և «Կապ չկա» հաղորդագրություն;
   - գլխավոր էջի hero-ի բարձրանալու անիմացիան՝ միայն առաջին բացման ժամանակ, cache-ից եկած նկարներին՝ առանց fade-ի;
   - առաջին բեռնման քաշը (≈851 ԿԲ, 96 ֆայլ). գտնել, թե ինչն է բեռնվում առանց պետքի։
5. Սպասում են (մի՛ սկսեք). ⏸ նշվածները, Զ1, Զ2 (`app/app.css`), Հարց 6 (VAPID)՝ «Կարգեր և վարքեր»-ի հետ։

**Ինչպես բաժանել մեկ ֆայլը** (այսպես են արվել chat-room, telegram-search, prayer-layout).
- Ճյուղ `chore/<անուն>-split` `origin/main`-ից։ Տողերը տեղափոխել **բառացի** `<անուն>/` պանակի մասերի մեջ, իսկ հին
  ֆայլը թողնել որպես կարճ մուտք (re-export), որ ոչ մի import չփոխվի։ Ամեն ֆայլ ≤200 տող, վերջում footer «Ինչ է անում այս ֆայլը»։
- Ապացույց, որ վարքը նույնն է. մաքուր ֆունկցիաների համար՝ հին ֆայլի պատճենը scratchpad-ում և հազարավոր պատահական
  մուտքերով համեմատություն (0 տարբերություն), սերվերի համար՝ Miniflare թեստերը, UI-ի համար՝ Playwright-ով էջերի
  համեմատություն staging-ում առաջ և հետո, համաժամեցման համար՝ dry-run.
  `gh workflow run cloud-sync.yml --ref <ճյուղ> -f environment=staging -f mode=dry-run` (log-ում `"failed":false`)։
- `docs/ARCHITECTURE.md`-ի տողը թարմացնել, `node scripts/build-architecture-page.mjs`, `bash scripts/check.sh`։
- Push, հետո staging. `git checkout staging && git pull && git merge --no-edit <ճյուղ>`. `docs/work/refactor.md`-ի
  conflict-ում պահել երկու կողմը, `docs/architecture.html`-ը նորից գեներացնել։ check.sh-ից հետո
  `git checkout -- docs/architecture/files.md` (staging-ում այն գեներացվում է)։

**Երբ պռոդ** (միայն տիրոջ «հանիր պռոդ»-ից հետո), ամեն ճյուղը մեկ առ մեկ.
1. `git merge origin/main` ճյուղի մեջ → `check.sh` → `git diff --stat origin/main...<ճյուղ>`-ում միայն այդ քայլի ֆայլերը։
2. PR `gh api`-ով → squash merge → սպասել main-ի «Deploy»-ին։
3. Ստուգել պռոդը. `/`, `/search?q=աղոթք`, `/places`, `/places/surb-hovhannes-ijevan`, `/psalms/1`, `/daily`, `/pray`,
   `/saved`, `/auth/telegram` → 200, `/auth/google` → 302, `/namak` → 404, `/api/search-page?q=աղոթք` → 20 արդյունք։
   Փոխված էջերը՝ deploy-ից առաջ և հետո համեմատել (HTML-ի `<main>`-ի hash կամ Playwright, սխալներ չկան)։
4. `main`-ը միացնել `staging`-ին, վերջում մեկ docs PR՝ այս ֆայլի «Արված»-ով։

**Չմոռանալ**. `docs/architecture/file-notes.md`-ը դեռ միայն staging-ում է («Քարտեզ» չատի աշխատանքը). իմ նոր ֆայլերի
(`auth-helpers.ts`, `use-signed-in.ts`, `private-chat/`, `workers/chat-room/`, `shared/telegram-search/`,
`prayer-layout/`, `tests/worker-*.test.ts`) նշումները ավելացնում է «Քարտեզ»-ը, երբ այն main գնա։

## Հերթ

### Ա. Անվտանգության ցանց (միայն թեստեր, կայքը չի փոխվում)
- [x] Ա1. `scripts/smoke.mjs`. սաղմոսի համարը, հղման քարտը (og:image), որոնումը, `/places`, `/ognutyun`, `/api/search-index` (հասցեները՝ էջերից, staging-ում `/psalms/1` չկա). մեդիան չի ստուգվում՝ այն գալիս է CDN-ից, ոչ թե Worker-ից, և նրա ձախողումը սխալ rollback կաներ
- [x] Ա2. `tests/telegram-bridge.test.ts`-ը (1054 տող) բաժանված է 6 ֆայլի. `worker-integration.test.ts` (Miniflare, կայքը), `cloud-sync-import.test.ts`, `navigation-client.test.ts`, `async-lifecycle.test.ts`, `search-hits.test.ts`, օգնական `cloud-library-seed.ts`. `delayedValue`-ն՝ `worker-setup.ts`-ում։ Թեստերը բառացի են, 255 → 255։ `worker-integration.test.ts`-ը 542 տող է. մեկ թեստը միայնակ 438 տող է, առանց թեստը փոխելու չի կրճատվում
- [x] Ա2բ (տիրոջ խնդրանքով). 438 տողանոց մեծ թեստը և SSR-ի ծանրաբեռնվածության թեստը նորից գրված են ավելի կարճ, նույն ստուգումներով. `library-pages`, `library-media`, `library-search`, `library-personal`, `library-load` (`*.test.ts`) և օգնական `library-worker.ts`. ամեն ֆայլ ≤131 տող։ Ամեն ֆայլի վերջում ստուգվում է, որ կայքը դրսից ոչինչ չի կանչել։ `worker-integration.test.ts`-ը չկա
- [x] Ա3. Ինտեգրացիոն թեստ. մուտք (`/auth/telegram`, `/telegram/session`, `/auth/logout`)
- [x] Ա4. Ինտեգրացիոն թեստ. `/telegram/webhook` (սխալ secret → մերժում)
- [x] Ա5. Ինտեգրացիոն թեստ. `/api/reminders`, `/api/push`, `/api/highlights`, `/api/saved-verses`
- [x] Ա6. Ինտեգրացիոն թեստ. `/places/new` և ադմինի action առանց իրավունքի → 403
- [ ] Ա7. `qa-ui-smoke.mjs`. որոնում և պահել/հանել

### Բ. Կրկնությունների միավորում (վարքագիծը նույնն է)
- [ ] Բ1. `durationLabel` (`material-media.tsx`, `material-result-card.tsx`) ⏸
- [ ] Բ2. `formatWhen` (`reminder-button.tsx`, `reminder-indicator.tsx`) ⏸
- [x] Բ3. Քարտեզի `currentTheme` (`visitor-map.tsx`, `places-map.tsx`) → `app/utils/map-style.ts` (bundle-ների տարբերությունը՝ միայն այդ տողի տեղը) — պռոդում, [#316](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/316)
- [x] Բ4. `useSignedIn` (`continue-reading.tsx`, `utils/place-visits.ts`)
- [x] Բ5. `constantTimeEqual`, `toHex`, `readCookie` → մեկ ֆայլ `app/auth/`-ում
- [x] Բ6. `isLocalDevelopmentRequest`. `admin.server.ts`-ինը ոչ մի տեղից չէր կանչվում (մեռած կոդ)՝ ջնջված։ Մնում է `telegram-user.server.ts`-ինը (տան Wi-Fi-ից հեռախոսով փորձելու համար). պռոդի build-ում այն միշտ `false` է
- [ ] Բ7. `yerevanDay` (4 տարբերակ) ⏸
- [x] Բ8. `MEDIA_DIRECT_FROM` var-ը (ամսաթիվը անցել է)

### Գ. Կապերի քանդում
- [~] Գ1. Որոնման վիճակագրության բանալին՝ առանձին `SEARCH_ANALYTICS_SECRET` (հինը fallback). secret-ը դնում է տերը
- [x] Գ2. Համաժամեցումը (cloud-sync) այլևս գաղտնաբառ չի պահանջում. Bridge սերվերի 17 չգործող կարգավորումը հանված են `config.ts`-ից, workflow-ներից, օրինակ ֆայլերից։ Worker-ի համանուն secret-ը **մնում է** (որոնման վիճակագրության fallback)
- [x] Գ3. `scripts/setup-github-sync.sh`-ն այլևս չի ստեղծում GitHub-ի `TELEGRAM_BRIDGE_SHARED_SECRET`-ը (Գ2-ից հետո ոչ մեկը չի կարդում)

### Դ. Ջնջումներ (միայն տիրոջ պատասխանից հետո, տես «Հարցեր»)
- [x] Դ1. Հին HTTP Bridge (`services/telegram-bridge/src/server.ts`, `app.ts`, `media-scheduler.ts`, `range.ts`, `search-index.ts`, `mock-adapter.ts`, `category-mapping.ts`, `app/data/telegram-bridge-config.server.ts`, `scripts/staging-preview.mjs`, `bridge:*` script-եր, Dockerfile-ի CMD)
- [x] Դ2. Անձնական չատ (մնում է, տիրոջ որոշում. կոդը մաքրված է) (`PRIVATE_CHAT_OPEN = false`)
- [x] Դ3. Հին D1 աղյուսակներ (`categories`, `telegram_*`, `sacred_*`)
- [x] Դ4. Հին լոգոների էսքիզներ (`design/logo/concept-*`, `emblem*`, `tree-of-life*`) և դրանց գեներատորները ջնջված են։ 5 ձեռքով script-երը մնում են (տե՛ս հարց 5)

### Ե. 200 տողից մեծ ֆայլերի բաժանում (55 ֆայլ)
Ամեն ֆայլը՝ առանձին քայլ։ Bridge-ի և չատի ֆայլերը չբաժանել, մինչև Դ1/Դ2-ի որոշումը (գուցե ջնջվեն)։
- [ ] `app/app.css` — 1193 ⏸
- [x] `services/telegram-bridge/src/gramjs-adapter.ts` — 953 → 6 + `gramjs-adapter/` 9 մաս (կեղծ Telegram, 2000 փորձ, 0 տարբերություն) [#305](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/305)
- [ ] `app/routes/search.tsx` — 920 ⏸
- [ ] `app/routes/category.tsx` — 720 ⏸
- [x] `app/components/private-chat.tsx` — 696 → 190 + `app/components/private-chat/`
- [x] `app/data/place-intake.server.ts` — 639 → 10 + `app/data/place-intake/` 5 մաս (կեղծ բոտ/D1/Nominatim, 50000 փորձ, 0 տարբերություն) staging
- [ ] `app/components/page-skeleton.tsx` — 636 ⏸
- [ ] `app/components/story-editor.tsx` — 612 ⏸
- [x] `shared/telegram-search.ts` — 590 → 16 + `shared/telegram-search/`
- [ ] `app/data/cloud-library.server.ts` — 577 ⏸
- [ ] `app/components/material-media.tsx` — 577 ⏸
- [x] `workers/chat-room.ts` — 574 → 194 + `workers/chat-room/`
- [ ] `app/components/highlight-layer.tsx` — 543
- [ ] `app/root.tsx` — 522 ⏸
- [ ] `app/components/material-result-card.tsx` — 507 ⏸
- [x] `app/components/places-map.tsx` — 508 → 187 + `places-map/` 6 մաս (load-ի մարմինը և 2 hook՝ բառացի). կեղծ maplibre-ով 2000 փորձ, 0 տարբերություն, մուտացիաները նկատվել են — պռոդում, [#317](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/317)
- [x] `app/utils/story-render.ts` — 471 → 17 + `app/utils/story-render/` (4000 պատահական համեմատություն, 0 տարբերություն)
- [x] `services/telegram-bridge/src/wrangler-cloud-target.ts` — 463 → 4 մաս (կեղծ wrangler, 1500 փորձ, 0 տարբերություն) [#304](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/304)
- [ ] `app/routes/admin-place.tsx` — 446 ⏸
- [ ] `app/routes/admin.tsx` — 438 ⏸
- [ ] `app/routes/admin-places.tsx` — 430 ⏸
- [x] `services/telegram-bridge/src/app.ts` — 416 (ջնջված, Դ1)
- [x] `app/utils/video-dock.ts` — 400 → 7 + `app/utils/video-dock/` (4000 փորձ jsdom-ում, 0 տարբերություն)
- [~] `app/routes/places.tsx` — 389 → 140 + `app/components/places/` 4 մաս (ճյուղ `chore/places-route-split`)
- [x] `workers/app.ts` — 387 → 91 + `workers/app/` 6 մաս (կեղծ cache/React Router, 30000 հարցում, 0 տարբերություն, Miniflare թեստերը կանաչ) staging
- [x] `app/utils/prayer-layout.ts` — 372 → 8 + `app/utils/prayer-layout/`
- [ ] `app/components/reminder-button.tsx` — 359 ⏸
- [x] `app/auth/telegram-user.server.ts` — 340 → 5 մաս (իրական HMAC, 3000 փորձ, 0 տարբերություն) [#301](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/301)
- [ ] `app/routes/saved.tsx` — 353 ⏸
- [ ] `app/components/telegram-content.tsx` — 352 ⏸
- [x] `app/data/telegram-bot-replies.server.ts` — 346 → 9 + `app/data/telegram-bot-replies/` 4 մաս (կեղծ Telegram/env, 30000 փորձ, 0 տարբերություն) staging
- [ ] `app/components/site-nav.tsx` — 343 ⏸
- [x] `services/telegram-bridge/src/cloud-sync.ts` — 342 → 4 մաս (4000 փորձ, 0 տարբերություն) [#303](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/303)
- [ ] `app/components/prayer-layout-editor.tsx` — 337 ⏸
- [x] `app/data/places.server.ts` — 323 → 9 + `app/data/places/` 5 մաս (կեղծ D1/R2/Telegram, 4000 փորձ, 0 տարբերություն) staging
- [ ] `app/routes/material.tsx` — 314 ⏸
- [x] `shared/telegram-bridge-contract.ts` — 313 → 9 + `shared/telegram-bridge-contract/` (200000 կանչ, 0 տարբերություն)
- [x] `app/components/psalm-read-along.tsx` — 306 → 195 + `psalm-read-along/` 5 մաս (4 hook, մարմինները բառացի, effect-ների հերթականությունը նույնը). jsdom-ում կեղծ ձայնով 2000 փորձ, 0 տարբերություն, մուտացիաները նկատվել են — պռոդում, [#318](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/318)
- [ ] `app/routes/place-new.tsx` — 304 ⏸
- [x] `app/data/reminders.server.ts` — 291 → 3 մաս (կեղծ D1, 3000 փորձ, 0 տարբերություն) [#297](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/297)
- [x] `services/telegram-bridge/src/mock-adapter.ts` — 284 → 3 մաս (3000 փորձ, 0 տարբերություն) [#302](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/302)
- [ ] `app/components/glossary-layer.tsx` — 276 ⏸
- [ ] `app/routes/admin-usage.tsx` — 271 ⏸
- [ ] `app/components/category-cards.tsx` — 251 ⏸
- [x] `app/auth/admin.server.ts` — 237 → 4 մաս (4000 փորձ, 0 տարբերություն) [#300](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/300)
- [ ] `app/components/reminder-alarm.tsx` — 232 ⏸
- [x] `app/data/saved-materials.server.ts` — 228 → 2 մաս (2000 փորձ, 0 տարբերություն) [#299](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/299)
- [x] `services/telegram-bridge/src/server.ts` — 223 (ջնջված, Դ1)
- [x] `app/components/reading-calendar.tsx` — 218 → 113 + `reading-calendar/grid.tsx`, `day-entries.tsx` (jsdom, 2000 փորձ, 0 տարբերություն, 2 մուտացիա նկատվել է) — պռոդում, [#315](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/315)
- [x] `app/components/visitor-map.tsx` — 212 → 185 + `visitor-map/bar-list.tsx`; չօգտագործվող `radius`-ը հանված է (bundle-ում նույնն է) — պռոդում, [#317](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/317)
- [ ] `app/components/settings-panel.tsx` — 212 ⏸
- [ ] `app/components/page-layout.tsx` — 209 ⏸
- [ ] `app/routes/place.tsx` — 205 ⏸
- [x] `app/components/install-prompt.tsx` — 204 → 159 + `install-prompt/detect.ts` (jsdom, 3000 փորձ, 0 տարբերություն, մուտացիաները նկատվել են) — պռոդում, [#315](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/315)
- [ ] `app/components/candle-loader.tsx` — 203 ⏸

### Զ. CSS
- [ ] Զ1. `app/app.css`-ը (1193 տող) բաժանել ֆայլերի ըստ թեմայի (`app/styles/…`), դասերը և հերթականությունը նույնը ⏸
- [ ] Զ2. Չօգտագործվող CSS դասերը գտնել և հանել (ստուգել նաև դինամիկ դասերը)
- [x] Զ3. ESLint `react-hooks` կանոնով (միայն `warn`), ճյուղ `chore/eslint-react-hooks`, staging։ `eslint.config.js`, `pnpm lint:hooks`,
  check.sh-ը տպում է զգուշացումների թիվը (հիմա 4՝ `exhaustive-deps`) և կարմրում է միայն, եթե ESLint-ը չաշխատի։ Կոդը չի փոխվել։

## Հարցեր տիրոջը
1. ✅ Պատասխան (2026-12-13). ոչ մի տեղ չի աշխատում → Դ1։ `mock-adapter.ts`-ը մնում է (թեստերի համար), `config.ts`-ը մնում է (cloud-sync-ը կարդում է, Գ2-ից հետո՝ միայն պետք եղածը), VPS-ի `docker-compose`-ը՝ պահուստ։
2. ✅ Պատասխան. անձնական չատը (`/namak`) **մնում է**, տրամաբանությունը չփոխել, միայն մաքրել։
3. ✅ Պատասխան. ջնջել։ Պռոդում (Storage report, 2026-12-13) 8-ը դատարկ են, `categories`-ում 7 հին անուն → migration 0084։
4. ✅ Պատասխան. հին լոգոները ջնջել, մեր լոգոն աղավնին է։
5. ✅ Որոշում (2026-12-13). `set-bot-token.sh`, `set-cloudflare-token.sh`, `reindex-search.ts`, `prepare-speech.mjs`, `make-og-images.py`-ը մնում են. ոչ մի բան չեն խանգարում, պետք են հազվադեպ (token փոխելիս, որոնման կանոնը փոխելիս, նոր բաժնի նկար)։
6. Staging-ը և պռոդը նույն `VAPID_PUBLIC_KEY`-ն ունեն։ Առաջարկ. staging-ին առանձին բանալի (տերը է դնում Cloudflare-ում), ցածր առաջնահերթություն։

## Կարևոր մյուսների համար
- 2026-12-14. Սաղմոսի նվագարկիչ. ներքևի գոտուց վերցրած `<audio>`-ի իրադարձությունները՝ `app/utils/adopted-audio.ts`
  (`followAdoptedAudio`), իսկ `material-media.tsx`-ի React on…-երը աշխատում են միայն օգտագործվող նվագարկչի համար (`onlyActive`)։
  Տեղորոշման օգնություն. `deviceKind()`-ը հիմա վերադարձնում է նաև `mac` և `windows` (`app/utils/my-location.ts`)։
- 2026-12-13. Գ2-ից հետո GitHub Actions-ի `TELEGRAM_BRIDGE_SHARED_SECRET`-ը ոչ մեկը չի կարդում (տերը կարող է ջնջել GitHub Secrets-ից)։
  Cloudflare Worker-ի **համանուն** secret-ը մի՛ ջնջեք։ `app/utils/prayer-layout.ts`-ը մուտք է, մասերը՝ `app/utils/prayer-layout/`։
- 2026-12-13. Պռոդում են. `workers/chat-room/`, `shared/telegram-search/` (ներմուծումները մնում են `shared/telegram-search`-ից),
  `app/components/private-chat/`, `app/auth/auth-helpers.ts`, `app/utils/use-signed-in.ts`։ Worker-ի ինտեգրացիոն թեստերի
  ընդհանուր մասը՝ `tests/worker-setup.ts` (`startWorker`, `applyMigrations`, `signIn`)։
- 2026-12-12. ամեն ֆայլի վերջում, որին դիպչում ենք, մեկնաբանություն «Ինչ է անում այս ֆայլը» (`CLAUDE.md` «Clean code»)։
- 2026-12-12. նոր կոդում ֆայլը՝ առավելագույնը 200 տող։ 200-ից մեծ ֆայլին տող մի ավելացրեք, նախ այն բաժանեք (`CLAUDE.md` «Clean code»)։

## Արված
- 2026-12-14 — Տիրոջ խնդրանքով ուղղումներ. սաղմոսի կոճակը չի պտտվում հաջորդին անցնելուց հետո — [#319](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/319), [#320](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/320); /places. տեղորոշման վահանակ ✕ և ըստ սարքի, «Կիսվել»-ի cursor, քարտեզը համակարգչում շրջանակով — [#321](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/321); էջի ոլորումը skeleton-ի ժամանակ — [#314](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/314)
- 2026-12-14 — Ե UI. places-map.tsx (508 → 187) և visitor-map.tsx — [#317](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/317), psalm-read-along.tsx (306 → 195) — [#318](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/318)
- 2026-12-14 — Ե UI. reading-calendar.tsx, install-prompt.tsx — [#315](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/315), Բ3 `currentTheme` — [#316](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/316)
- 2026-12-14 — Զ3 ESLint `react-hooks` — [#312](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/312), Ա1 smoke-ի նոր էջեր — [#313](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/313)
- 2026-12-14 — Ե սրբավայրեր և Worker. places.server, place-intake, bot-replies, workers/app.ts — [#308](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/308), [#309](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/309), [#310](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/310), [#311](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/311)
- 2026-12-13 — Ե համաժամեցում. mock-adapter, cloud-sync, wrangler-cloud-target, gramjs-adapter — [#302](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/302), [#303](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/303), [#304](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/304), [#305](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/305)
- 2026-12-13 — Ե սերվեր. reminders, saved-materials, admin, telegram-user — [#297](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/297), [#299](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/299), [#300](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/300), [#301](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/301)
- 2026-12-13 — Ե video-dock.ts → 5 մաս — [#295](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/295), telegram-bridge-contract.ts → 5 մաս (sync dry-run կարգին, պռոդի 10 էջ՝ նույնը) — [#296](https://github.com/T0n0yan/armenian-apostolic-digital-library/pull/296)
