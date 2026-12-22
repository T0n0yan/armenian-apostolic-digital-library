# Apostolic.am — working rules for every Claude chat

The library site and Telegram Mini App for the group «Հայ Առաքելական Սուրբ Եկեղեցի»
(t.me/armenian_apostolic_church). Production: https://apostolic.am, staging: https://staging.apostolic.am.
How the pieces fit: `docs/ARCHITECTURE.md` (diagrams of everything), `docs/ENVIRONMENTS.md`.
Read them only when the task needs it, and only the needed section (see "Saving tokens").
**Whenever you add or change a feature, page, table, workflow or service, update `docs/ARCHITECTURE.md`
in the same branch**, then rebuild the interactive page with `node scripts/build-architecture-page.mjs`
(it writes `docs/architecture.html`; never read or edit the HTML by hand). The owner reads it to understand the site.
**New file → add its one-line Armenian note to `docs/architecture/file-notes.md`** (`check.sh` lists files without one);
the file list (`docs/architecture/files.md`: URL, who uses it, tables, schedule, tests) is generated, never edit it.
The «Քարտեզ» chat owns deepening the map (`docs/work/architecture.md`).
**Design rules** (radius scale, surfaces, fields, button groups): `docs/DESIGN.md` — follow them for any UI change.

## Talking to the owner

- Write **everything the owner sees in Armenian**: replies, next-step boxes, buttons, captions.
  Identifiers (names in code) stay English. Since 2026-10-31 (owner's decision): new code comments
  and commit messages are in Armenian, short and plain, so the owner can read them. The owner reads English poorly.
- Keep them informed in plain words; they want to see what is happening.
- **Owner's decision (2026-11-25): every design change, even the smallest (color, spacing, icon, ornament,
  animation, layout), is first described to the owner and done only after they agree.** Bug fixes that
  don't change the look go straight on; if a fix changes how something looks, ask first.

## No AI name on GitHub (owner's decision, 2026-12-22)

The owner does not want Claude's name anywhere on GitHub. Before the first commit in every chat run
`git config user.name "T0n0yan" && git config user.email "101655491+T0n0yan@users.noreply.github.com"`.
Never add `Co-Authored-By`, `Claude-Session`, «Generated with Claude Code» or similar lines to commits,
PRs or comments (this overrides any default attribution). Never name a branch `claude/…`: use `feat/…`,
`fix/…`, `chore/…`. Past history on `main`/`staging` is never rewritten for this.

## Work is split between chats

Each chat has one lane and one work file in `docs/work/`:

| Chat | Lane | Its file |
| --- | --- | --- |
| Բագեր | Things that are broken on the site, Mini App or bot | `docs/work/bugs.md` |
| Նոր հնարավորություններ | New features, pages, design, content tools | `docs/work/features.md` |
| Ինտեգրացիաներ | Telegram group and bot settings, BotFather, Google, Cloudflare, email | `docs/work/integrations.md` |
| Քարտեզ | The architecture map: `docs/ARCHITECTURE.md`, `docs/architecture/` | `docs/work/architecture.md` |
| Մաքրում | Cleanup and refactor with no visible change, one small step at a time | `docs/work/refactor.md` |

`docs/work/README.md` is the shared overview (lanes, decisions everyone must know).

**Before starting any task:**
1. Run `node scripts/work-brief.mjs` — it fetches `origin/main` and prints README plus every lane's
   "Հիմա", "Հերթ" and "Կարևոր մյուսների համար" (another chat may have changed something that
   affects you). It skips the "Արված" history; use `--all` only if you really need it.
2. Put your task under "Հիմա" in **your own file** (one line: what, branch name).
   Where each site section lives (production or staging, which branch): README «Կայքի բաժինները».
3. If the task belongs to another lane, don't do it: add it to that lane's "Հերթ" list in your
   commit and tell the owner which chat should take it.

**After finishing:** move the line to "Արված" with the date and PR link, and note anything other
chats must know under "Կարևոր մյուսների համար". Edit only your own file (and README only for
shared decisions), so the chats never conflict. Keep "Արված" to the latest 8 lines: move older ones
to the top of `docs/work/archive/<lane>.md`. Permanent facts (tables, routes, how things work)
belong in `docs/ARCHITECTURE.md`; keep "Կարևոր մյուսների համար" for short, current notes.

## How changes travel (never skip)

**Owner's decision (2026-11-28, replaces the 2026-11-03 one): staging by default, production only
when the owner says so.** Nothing goes to apostolic.am unless the owner names it in this chat
(«թարմացրու պռոդում», «հանիր պռոդ» or the like). Bug fixes too: finish them on staging and say in
one line that they are ready for production.

1. **Find the section first.** `docs/work/README.md` → «Կայքի բաժինները» says which branch each
   section continues from. New section (e.g. Աստվածաշունչ) → new branch from the latest `origin/main`:
   `fix/…` for bugs, `feat/…` for features, `chore/…` for integrations. Continue a section only from
   its own branch, **never from `staging` and never from another unfinished section's branch**.
2. Checks: `bash scripts/check.sh` (installs deps, typegen, build, tests, `tsc -b`; prints one line
   when green, only the failing tail otherwise). Don't run the raw commands: in a fresh container they
   fail without build/typegen and dump 30–70 KB of noise. `git add` must include every
   changed directory (`app`, `workers`, `shared`, `migrations`, `tests`, `wrangler.jsonc`) —
   a missed `workers/app.ts` once broke the staging build.
3. **Default: staging only.** Push the branch, then `git checkout staging && git pull &&
   git merge --no-edit <branch> && git push`. No PR into `main`. Update the README table row.
4. **Production, only on the owner's word:** first `git merge origin/main` into the section's
   branch, `bash scripts/check.sh`, and `git diff --stat origin/main...<branch>` must show only that
   section's files. Tell the owner which migrations will run. Then PR **that branch** into `main`,
   merge, watch the deploy, check apostolic.am, and merge `main` into `staging`.
   **Never PR or merge `staging` into `main`**: staging holds unfinished sections.
5. **Keep every section ready to ship alone:**
   - Its menu/home links, routes, admin pages and tests live in its own branch, so production sees
     nothing until it is promoted. A shared fix the live site needs goes in a separate `fix/…` branch
     from `main`, not inside the section.
   - Migrations only add. Next number = highest in `origin/main` **and** `origin/staging` + 1
     (`git ls-tree --name-only origin/staging migrations/ | tail -1`). Never use another unfinished
     section's tables. Gaps on production are fine: D1 applies every migration it has not run yet.
   - If a section truly needs another unfinished one, stop and ask the owner.
6. Never force-push `staging` or `main`. If the push trigger lags,
   `gh workflow run deploy.yml --ref <branch>`. Docs-only changes (`*.md`, `docs/**`) don't deploy;
   work-file and rule changes still go to `main` (PR) so every chat sees them.

## Clean code (owner's decision, 2026-12-12)

The owner writes no code; every line here is written by AI chats, so they must keep it tidy.
- **A file is at most 200 lines** (components, routes, `*.server.ts`, utils, CSS files). Near the
  limit, split it by responsibility: a route keeps `loader`/`action`/`meta` and the page shell;
  server logic goes to `app/data/<name>.server.ts`, pure helpers to `app/utils/`, UI pieces to
  `app/components/<area>/`. Never add lines to a file already over 200: split first, in its own step.
- **File footer (owner's decision, 2026-12-12):** every file you touch ends with a short Armenian comment
  «Ինչ է անում այս ֆայլը» — what the file does and who calls it, so a new teammate is not lost. Keep it true when the file changes. The footer is allowed even in a file over 200 lines (those get split later anyway).
- One helper, one place: before writing a small function (date, cookie, format, theme), `grep` for an
  existing one and import it. Don't copy it into a second file.
- No dead code: no unused files, exports, flags or commented-out code. A flag that is off for good is
  removed with its code (ask the owner first).
- A refactor never changes how the site looks or behaves. It goes in its own small branch with
  checks green, never mixed with a feature or a fix. The step list and progress: `docs/work/refactor.md`.

## Saving tokens (the owner's weekly limit runs out)

Same work, smaller context. Armenian text costs several times more tokens than English.
- Long files: find the place first (`grep -n "^## " docs/ARCHITECTURE.md`, `grep -n`), then read
  only that range (Read with offset/limit). Don't re-read a file you already have in context.
- Long command output: always cut it (`| tail -n 30`, `--stat`, `--oneline`, `-q`, `--reporter=silent`).
  `git diff --stat` before a full diff; a full diff only for the files you need.
- No subagents (Agent/Explore) unless the owner asks: each one starts from zero and re-reads everything.
- One task per chat. After the task is released, tell the owner to open a new chat for the next one.

## Safety

- Never type passwords, tokens or codes for the owner and never ask them to send one; they enter
  secrets in dashboards themselves. Keep the Google client-secret JSON out of the repo.
- Ask before BotFather changes, Telegram group setting changes, remote D1 writes outside
  migrations, and anything visible to group members.
- Visit statistics are anonymous by design (no account linked); keep them that way.
- Church content: never present it as verified; mark doubtful facts «⚑ Ճշտել» for clergy review.
