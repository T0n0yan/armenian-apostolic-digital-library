import { env } from "cloudflare:workers";
import mapCss from "maplibre-gl/dist/maplibre-gl.css?url";
import { Activity, Ban, BookOpenText, Bot, Church, CirclePlay, Gauge, Check, Crown, MapPin, MonitorSmartphone, RefreshCw, ShieldCheck, UserPlus, Users } from "lucide-react";
import { data, Form, Link, redirect, useNavigation, useSearchParams } from "react-router";
import { useEffect, useState } from "react";

import type { Route } from "./+types/admin";
import { createAdminNavigationCookie, requireOwner, requireSameOrigin } from "../auth/admin.server";
import { ADMIN_PERMISSIONS, isAdminPermission, parsePermissions } from "../utils/admin-permissions";
import { AdminRightsDialog } from "../components/admin-rights-dialog";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { fieldControl, fieldLabel, panelSection, primaryButton } from "../components/ui-styles";
import {
  getContentChatId,
  getSyncOverview,
  isTelegramUserId,
  listPublishers,
  listSiteAdminCandidates,
  listWithheldAuthors,
  removeManualPublisher,
  setPublisherStatus,
  setSiteAdminRole,
  setAdminAccess,
  countOwners,
} from "../data/publishers.server";
import { formatArmenianDate } from "../utils/armenian-date";
import { siteStats, type Platform } from "../data/presence.server";
import { bumpCacheEpoch, dispatchCloudSync } from "../data/site-refresh.server";
import { botStatus, connectBot, postGroupWelcome, readGroupWelcome, saveGroupWelcome } from "../data/telegram-bot-replies.server";
import { RouteErrorPage } from "../components/error-page";
import { VisitorMap } from "../components/visitor-map";
import { BotVisits, RealVisitors } from "../components/visitor-stats";
import { formatYerevanDateTime } from "../utils/armenian-date";

// Այցելուների քարտեզի կոճակների (+/−) և աղբյուրի նշանի ոճը։
export const links: Route.LinksFunction = () => [{ rel: "stylesheet", href: mapCss }];

export function meta() {
  return [{ title: "Կառավարում — Apostolic.am" }, { name: "robots", content: "noindex, nofollow" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  // Someone who typed /admin without access is taken to the library instead of an error.
  const admin = await requireOwner(request, env.DB).catch((error: unknown) => {
    if (error instanceof Response && (error.status === 401 || error.status === 403)) throw redirect("/");
    throw error;
  });
  const chatId = await getContentChatId(env.DB);
  const [publishers, withheld, siteUsers, sync, stats] = await Promise.all([
    chatId ? listPublishers(env.DB, chatId) : Promise.resolve([]),
    chatId ? listWithheldAuthors(env.DB, chatId) : Promise.resolve([]),
    listSiteAdminCandidates(env.DB),
    chatId ? getSyncOverview(env.DB, chatId) : Promise.resolve(null),
    siteStats(env.DB).catch(() => null),
  ]);
  const bot = await botStatus().catch(() => null);
  const url = new URL(request.url);
  const refreshed = url.searchParams.get("refreshed");
  const isProduction = (env as { PUBLIC_URL?: string }).PUBLIC_URL === "https://apostolic.am";
  return data({ admin, chatId, publishers, withheld, siteUsers, sync, stats, refreshed, bot, botMessage: url.searchParams.get("bot"), welcome: url.searchParams.get("welcome"), welcomeText: await readGroupWelcome(env.DB), isProduction, canSync: Boolean((env as { GITHUB_SYNC_TOKEN?: string }).GITHUB_SYNC_TOKEN) }, {
    headers: { "Set-Cookie": createAdminNavigationCookie(request) },
  });
}

export async function action({ request }: Route.ActionArgs) {
  const admin = await requireOwner(request, env.DB);
  requireSameOrigin(request);
  const form = await request.formData();
  const intent = form.get("intent");

  // "Կապել բոտը": the bot's messages come to this site (/start, /help replies).
  if (intent === "connect-bot") {
    const result = await connectBot().catch(() => ({ ok: false }));
    return redirect(`/admin?bot=${result.ok ? "connected" : "failed"}`);
  }

  // The group welcome: a preview in the private support group, or the real post (pinned, silent)
  // in the main group. Only production's bot is a member of the main group.
  // The owner's own welcome text («Պահել տեքստը»), or the default back («Վերադարձնել»).
  if (intent === "welcome-save" || intent === "welcome-reset") {
    await saveGroupWelcome(env.DB, intent === "welcome-save" ? String(form.get("text") ?? "") : "");
    return redirect(`/admin?welcome=saved#welcome`);
  }
  if (intent === "welcome-preview" || intent === "welcome-post") {
    const target = intent === "welcome-preview"
      ? (env as { SUPPORT_CHAT_ID?: string }).SUPPORT_CHAT_ID?.trim()
      : await getContentChatId(env.DB);
    // The preview is pinned too (the support group is private), so the owner sees exactly that.
    const result = target ? await postGroupWelcome(target, true, await readGroupWelcome(env.DB)).catch(() => ({ ok: false, description: "" })) : { ok: false, description: "Խումբը չի գտնվել" };
    const outcome = result.ok ? (intent === "welcome-post" ? "posted" : "previewed") : `failed:${result.description ?? ""}`;
    return redirect(`/admin?welcome=${encodeURIComponent(outcome)}#welcome`);
  }

  // "Թարմացնել կայքը": every cached page is rebuilt now, and Telegram is synced again.
  if (intent === "refresh-site") {
    await bumpCacheEpoch(env.DB);
    const synced = await dispatchCloudSync(env as { GITHUB_SYNC_TOKEN?: string; GITHUB_SYNC_REPO?: string }).catch(() => false);
    return redirect(`/admin?refreshed=${synced ? "sync" : "cache"}`);
  }

  if (intent === "site-admin" || intent === "site-member") {
    const userId = form.get("userId");
    if (typeof userId !== "string" || !userId) return data({ error: "Օգտատերը չի գտնվել։" }, { status: 400 });
    if (intent === "site-member") {
      const target = await env.DB.prepare("SELECT owner FROM admin_access WHERE user_id = ?").bind(userId).first<{ owner: number }>();
      if (target?.owner === 1 && await countOwners(env.DB) <= 1) return data({ error: "Գլխավոր ադմինին հնարավոր չէ հեռացնել։" }, { status: 409 });
    }
    await setSiteAdminRole(env.DB, userId, intent === "site-admin" ? "admin" : "member");
    // A new admin: the rights window opens right away.
    return redirect(intent === "site-admin" ? `/admin?rights=${encodeURIComponent(userId)}#admins` : "/admin?saved=1#admins");
  }

  if (intent === "admin-rights") {
    const userId = String(form.get("userId") ?? "");
    const owner = form.get("owner") === "on";
    const target = await env.DB.prepare("SELECT role FROM app_users WHERE id = ?").bind(userId).first<{ role: string }>();
    if (target?.role !== "admin") return data({ error: "Այս մարդը ադմին չէ։" }, { status: 400 });
    const current = await env.DB.prepare("SELECT owner FROM admin_access WHERE user_id = ?").bind(userId).first<{ owner: number }>();
    if (current?.owner === 1 && !owner && await countOwners(env.DB) <= 1) return data({ error: "Պետք է մնա գոնե մեկ գլխավոր ադմին։" }, { status: 409 });
    await setAdminAccess(env.DB, userId, owner, form.getAll("permissions").filter(isAdminPermission));
    return redirect("/admin?saved=1#admins");
  }

  const chatId = await getContentChatId(env.DB);
  if (!chatId) return data({ error: "Telegram խումբը դեռ համաժամեցված չէ։" }, { status: 409 });
  const telegramUserId = form.get("telegramUserId");
  if (!isTelegramUserId(telegramUserId)) return data({ error: "Telegram ID-ն պետք է լինի թվերից բաղկացած։" }, { status: 400 });
  const displayName = typeof form.get("displayName") === "string" ? String(form.get("displayName")).trim().slice(0, 120) : "";

  if (intent === "publisher-allow" || intent === "publisher-block") {
    await setPublisherStatus(env.DB, {
      chatId, telegramUserId, displayName,
      status: intent === "publisher-allow" ? "allowed" : "blocked",
      addedBy: admin.email,
    });
    return redirect("/admin?saved=1");
  }
  if (intent === "publisher-remove") {
    await removeManualPublisher(env.DB, chatId, telegramUserId);
    return redirect("/admin?saved=1");
  }
  return data({ error: "Անհայտ գործողություն։" }, { status: 400 });
}

const smallButton = "inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-control border border-edge bg-subtle px-3 text-[0.75rem] font-bold text-gold-bright disabled:opacity-60";
const row = "flex flex-wrap items-center justify-between gap-2 rounded-button border border-edge bg-subtle px-3 py-2.5";

function ActionButton({ intent, telegramUserId, userId, displayName, children, danger = false }: {
  intent: string; telegramUserId?: string; userId?: string; displayName?: string; children: React.ReactNode; danger?: boolean;
}) {
  const navigation = useNavigation();
  return (
    <Form method="post" preventScrollReset>
      <input type="hidden" name="intent" value={intent} />
      {telegramUserId ? <input type="hidden" name="telegramUserId" value={telegramUserId} /> : null}
      {userId ? <input type="hidden" name="userId" value={userId} /> : null}
      {displayName ? <input type="hidden" name="displayName" value={displayName} /> : null}
      <button className={`${smallButton}${danger ? " text-danger" : ""}`} type="submit" disabled={navigation.state !== "idle"}>{children}</button>
    </Form>
  );
}

export default function Admin({ loaderData, actionData }: Route.ComponentProps) {
  const { publishers, withheld, siteUsers, sync, stats, refreshed, canSync, bot, botMessage, welcome, welcomeText, isProduction } = loaderData;
  const navigation = useNavigation();
  const refreshing = navigation.state !== "idle" && navigation.formData?.get("intent") === "refresh-site";
  const error = actionData && "error" in actionData ? actionData.error : null;
  // The rights window: opened by «Իրավունքներ», or right after someone is made an admin (?rights=<id>).
  const [searchParams, setSearchParams] = useSearchParams();
  const [rightsFor, setRightsFor] = useState<string | null>(null);
  useEffect(() => { const id = searchParams.get("rights"); if (id) setRightsFor(id); }, [searchParams]);
  const rightsPerson = siteUsers.find((user) => user.id === rightsFor && user.role === "admin") ?? null;
  const closeRights = () => { setRightsFor(null); if (searchParams.has("rights")) setSearchParams((params) => { params.delete("rights"); return params; }, { replace: true, preventScrollReset: true }); };
  // Saving closes the window.
  const saving = useNavigation().formData?.get("intent") === "admin-rights";
  useEffect(() => { if (saving) setRightsFor(null); }, [saving]);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader eyebrow="Միայն ադմինների համար" title="Կառավարում" description="Ով կարող է հրապարակել Telegram խմբից կայք, և ով ունի կառավարման հասանելիություն։" />
      {error ? <p className="m-0 mb-3 rounded-control border border-[rgb(239_145_136/35%)] bg-[rgb(239_145_136/10%)] px-3 py-2.5 text-[0.8125rem] text-danger" role="alert">{error}</p> : null}

      <div className="grid gap-4">
        <section className={panelSection + " grid gap-3"}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="m-0 flex items-center gap-2 text-[1.0625rem]"><RefreshCw aria-hidden="true" size={19} className="text-gold" /> Թարմացնել կայքը</h2>
            <Form method="post">
              <input type="hidden" name="intent" value="refresh-site" />
              <button className={primaryButton} type="submit" disabled={refreshing}>
                <RefreshCw aria-hidden="true" size={16} className={refreshing ? "animate-search-spin" : ""} /> {refreshing ? "Թարմացվում է…" : "Թարմացնել հիմա"}
              </button>
            </Form>
          </div>
          <p className="m-0 text-[0.8125rem] leading-[1.6] text-muted">
            Telegram-ում փոփոխություն անելուց հետո սեղմիր. կայքը կվերցնի նոր տվյալները Telegram-ից{canSync ? "" : " (ավտոմատ համաժամեցումը միացված չէ, կթարմանան միայն պահված էջերը)"}, և բոլոր էջերը կթարմանան։
          </p>
          {refreshed ? (
            <p className="m-0 rounded-control border border-[rgb(74_160_96/40%)] bg-[rgb(74_160_96/10%)] px-3 py-2.5 text-[0.8125rem] text-[rgb(52_130_74)]" role="status">
              {refreshed === "sync" ? "✓ Էջերը թարմացված են։ Telegram-ի համաժամեցումը սկսվեց. նոր փոփոխությունները կհայտնվեն 2–5 րոպեում։" : "✓ Էջերը թարմացված են։"}
            </p>
          ) : null}
        </section>

        <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/places">
          <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><MapPin aria-hidden="true" size={19} className="text-gold" /> Սրբավայրեր</span>
          <span className="text-[0.8125rem] text-gold-bright">Առաջարկներ և քարտեզ →</span>
        </Link>

        <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/usage">
          <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><Gauge aria-hidden="true" size={19} className="text-gold" /> Կայքի վիճակը</span>
          <span className="text-[0.8125rem] text-gold-bright">Անվճար սահմանաչափեր →</span>
        </Link>

        {/* Ժամանակավոր. կիրակնօրյա պատուհանի նախադիտում (պատասխանը չի պահվում)։ */}
        <a className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} href="/?sunday=preview">
          <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><Church aria-hidden="true" size={19} className="text-gold" /> Կիրակնօրյա պատուհան</span>
          <span className="text-[0.8125rem] text-gold-bright">Նախադիտում →</span>
        </a>

        <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/glossary">
          <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><BookOpenText aria-hidden="true" size={19} className="text-gold" /> Բառարան</span>
          <span className="text-[0.8125rem] text-gold-bright">Բառեր և բացատրություններ →</span>
        </Link>

        <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/guides">
          <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><Church aria-hidden="true" size={19} className="text-gold" /> Կարգեր և վարքեր</span>
          <span className="text-[0.8125rem] text-gold-bright">Ուղեցույցներ, ՀՏՀ, տոնացույց →</span>
        </Link>

        <Link className={`${panelSection} flex items-center justify-between gap-3 text-inherit no-underline`} to="/admin/help">
          <span className="flex items-center gap-2 text-[1.0625rem] font-bold"><CirclePlay aria-hidden="true" size={19} className="text-gold" /> Օգնության տեսանյութեր</span>
          <span className="text-[0.8125rem] text-gold-bright">Վերբեռնել →</span>
        </Link>

        {stats ? <SiteStats stats={stats} /> : null}

        {bot ? (
          <section className={panelSection + " grid gap-3"}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 flex items-center gap-2 text-[1.0625rem]"><Bot aria-hidden="true" size={19} className="text-gold" /> Telegram բոտ</h2>
              <Form method="post">
                <input type="hidden" name="intent" value="connect-bot" />
                <button className={primaryButton} type="submit">{bot.connected ? "Կրկին կապել" : "Կապել բոտը"}</button>
              </Form>
            </div>
            <p className="m-0 text-[0.8125rem] leading-[1.6] text-muted">
              {bot.connected
                ? "✓ Բոտը կապված է այս կայքին. պատասխանում է /start և /help հրամաններին։"
                : "Բոտը դեռ կապված չէ. սեղմիր «Կապել բոտը», որ այն պատասխանի /start և /help հրամաններին։"}
              {bot.lastError ? ` Վերջին սխալը՝ ${bot.lastError}` : ""}
            </p>
            {botMessage ? <p className={`m-0 text-[0.8125rem] ${botMessage === "connected" ? "text-[rgb(52_130_74)]" : "text-danger"}`} role="status">{botMessage === "connected" ? "✓ Կապված է։ Գրիր բոտին /start։" : "Չհաջողվեց կապել. ստուգիր TELEGRAM_BOT_TOKEN-ը։"}</p> : null}
          </section>
        ) : null}

        {bot ? (
          <section id="welcome" className={panelSection + " grid gap-3"}>
            <h2 className="m-0 flex items-center gap-2 text-[1.0625rem]"><Bot aria-hidden="true" size={19} className="text-gold" /> Ողջույն խմբում</h2>
            <p className="m-0 text-[0.8125rem] leading-[1.6] text-muted">
              Բոտը խմբում հրապարակում է այս հաղորդագրությունը «📱 Բացել Telegram-ում», «🌐 Բացել բրաուզերում» և «✉️ Կապ մեզ հետ» կոճակներով և ամրացնում այն՝ առանց ծանուցման։
              Նախ սեղմիր «Նախադիտում». հաղորդագրությունը կգա և կամրացվի միայն Support խմբում։
            </p>
            <Form method="post" className="grid gap-2">
              <textarea className={`${fieldControl} min-h-[320px] resize-y text-[0.875rem] leading-relaxed`} name="text" defaultValue={welcomeText} key={welcomeText} maxLength={4000} aria-label="Ողջույնի տեքստը" />
              <p className="m-0 text-[0.75rem] text-faint">Տեքստը փոխեք այստեղ, սեղմեք «Պահել տեքստը», հետո՝ «Նախադիտում»։ Նկարն ու կոճակները ավելանում են ինքնաբերաբար։ Նկարով հաղորդագրությունում տեքստը կարող է լինել մինչև 1024 նիշ. ավելի երկարը կգնա առանց նկարի։</p>
              <div className="flex flex-wrap gap-2">
                <button className={primaryButton} type="submit" name="intent" value="welcome-save">Պահել տեքստը</button>
                <button className="inline-flex min-h-[46px] cursor-pointer items-center rounded-button border border-edge bg-subtle px-4 text-[0.8125rem] font-semibold text-muted" type="submit" name="intent" value="welcome-reset">Վերադարձնել նախնականը</button>
              </div>
            </Form>
            <div className="flex flex-wrap gap-2">
              <Form method="post"><input type="hidden" name="intent" value="welcome-preview" /><button className={primaryButton} type="submit">Նախադիտում Support խմբում</button></Form>
              {isProduction ? (
                <Form method="post" onSubmit={(event) => { if (!window.confirm("Հրապարակե՞լ և ամրացնել ողջույնը գլխավոր խմբում (առանց ծանուցման)։")) event.preventDefault(); }}>
                  <input type="hidden" name="intent" value="welcome-post" />
                  <button className={primaryButton} type="submit">Հրապարակել գլխավոր խմբում</button>
                </Form>
              ) : <span className="self-center text-[0.7812rem] text-faint">Գլխավոր խմբում հրապարակել կարելի է միայն apostolic.am-ից։</span>}
            </div>
            {welcome ? (
              <p className={`m-0 text-[0.8125rem] ${welcome.startsWith("failed") ? "text-danger" : "text-[rgb(52_130_74)]"}`} role="status">
                {welcome === "posted" ? "✓ Հրապարակվեց և ամրացվեց գլխավոր խմբում։" : welcome === "previewed" ? "✓ Նախադիտումը ուղարկվեց Support խումբ։" : welcome === "saved" ? "✓ Տեքստը պահված է։ Հիմա սեղմեք «Նախադիտում»։" : `Չհաջողվեց. ${welcome.slice(7) || "բոտը խմբում ադմին չէ՞"}`}
              </p>
            ) : null}
          </section>
        ) : null}

        <section className={panelSection + " grid gap-3"}>
          <h2 className="m-0 flex items-center gap-2 text-[1.0625rem]"><ShieldCheck aria-hidden="true" size={19} className="text-gold" /> Հրապարակողներ</h2>
          <p className="m-0 text-[0.8125rem] leading-[1.6] text-muted">
            Կայքում հայտնվում են միայն այս մարդկանց գրառումները։ Telegram խմբի ադմինները ավելանում են ավտոմատ։
            Ուրիշին թույլ տալու համար գրիր նրա Telegram ID-ն կամ ընտրիր ներքևի ցուցակից։ Փոփոխությունը կայքում երևում է մի քանի րոպեում։
          </p>
          {publishers.length === 0 ? <p className="m-0 text-[0.8125rem] text-faint">Դեռ ոչ ոք։ Առաջին համաժամեցումից հետո խմբի ադմինները կհայտնվեն այստեղ։</p> : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {publishers.map((publisher) => (
                <li className={row} key={publisher.telegramUserId}>
                  <span className="grid gap-0.5">
                    <strong className="text-[0.8125rem]">{publisher.displayName || publisher.telegramUserId}</strong>
                    <span className="text-[0.6875rem] text-faint">
                      {publisher.username ? `@${publisher.username} · ` : ""}ID {publisher.telegramUserId} · {publisher.status === "blocked" ? "արգելված" : publisher.source === "telegram_admin" ? "Telegram ադմին" : "թույլատրված"}
                    </span>
                  </span>
                  <span className="flex gap-1.5">
                    {publisher.status === "blocked"
                      ? <ActionButton intent="publisher-allow" telegramUserId={publisher.telegramUserId}><Check aria-hidden="true" size={14} /> Թույլատրել</ActionButton>
                      : <ActionButton intent="publisher-block" telegramUserId={publisher.telegramUserId} danger><Ban aria-hidden="true" size={14} /> Արգելել</ActionButton>}
                    {publisher.source === "manual" ? <ActionButton intent="publisher-remove" telegramUserId={publisher.telegramUserId}>Հեռացնել</ActionButton> : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Form className="grid gap-2 min-[620px]:grid-cols-[1fr_1fr_auto]" method="post">
            <input type="hidden" name="intent" value="publisher-allow" />
            <label className={fieldLabel}>Telegram ID<input className={fieldControl} name="telegramUserId" inputMode="numeric" pattern="(-100)?\d{3,20}" placeholder="123456789" required /></label>
            <label className={fieldLabel}>Անուն (ըստ ցանկության)<input className={fieldControl} name="displayName" maxLength={120} /></label>
            <button className={primaryButton + " self-end"} type="submit"><UserPlus aria-hidden="true" size={16} /> Թույլատրել</button>
          </Form>
        </section>

        <section className={panelSection + " grid gap-3"}>
          <h2 className="m-0 flex items-center gap-2 text-[1.0625rem]"><Users aria-hidden="true" size={19} className="text-gold" /> Թաքցված հեղինակներ</h2>
          <p className="m-0 text-[0.8125rem] leading-[1.6] text-muted">Այս մարդիկ գրել են խմբում, բայց նրանց գրառումները կայքում չեն երևում։</p>
          {withheld.length === 0 ? <p className="m-0 text-[0.8125rem] text-faint">Թաքցված գրառումներ չկան։</p> : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {withheld.map((author) => (
                <li className={row} key={author.telegramUserId}>
                  <span className="grid gap-0.5">
                    <strong className="text-[0.8125rem]">{author.displayName || author.telegramUserId}</strong>
                    <span className="text-[0.6875rem] text-faint">ID {author.telegramUserId} · {author.withheldCount} թաքցված գրառում{author.lastPostAt ? ` · վերջինը՝ ${formatArmenianDate(author.lastPostAt)}` : ""}</span>
                  </span>
                  <ActionButton intent="publisher-allow" telegramUserId={author.telegramUserId} displayName={author.displayName}><Check aria-hidden="true" size={14} /> Թույլատրել</ActionButton>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section id="admins" className={panelSection + " grid gap-3"}>
          <h2 className="m-0 flex items-center gap-2 text-[1.0625rem]"><Crown aria-hidden="true" size={19} className="text-gold" /> Կայքի ադմիններ</h2>
          <p className="m-0 text-[0.8125rem] leading-[1.6] text-muted">
            Այս էջը տեսնում է միայն գլխավոր ադմինը։ Մյուս ադմինները կարող են միայն այն, ինչ նշել եք «Իրավունքներ»-ում։ Ցուցակում են միայն նրանք, ովքեր գոնե մեկ անգամ մտել են կայք։
          </p>
          <ul className="m-0 grid list-none gap-2 p-0">
            {siteUsers.map((user) => {
              const rights = parsePermissions(user.permissions);
              return (
              <li className={row} key={user.id}>
                <span className="grid min-w-0 gap-0.5">
                  <strong className="text-[0.8125rem]">{user.displayName}{user.role === "admin" ? (user.owner ? " · 👑 գլխավոր ադմին" : " · ադմին") : ""}</strong>
                  <span className="text-[0.6875rem] text-faint">{user.username ? `@${user.username} · ` : ""}ID {user.telegramId}</span>
                  {user.role === "admin" && !user.owner ? <span className="text-[0.7188rem] text-muted">{rights.length ? rights.map((id) => ADMIN_PERMISSIONS[id].split("՝")[0].split(" (")[0]).join(" · ") : "Իրավունքներ դեռ չկան"}</span> : null}
                </span>
                {user.role === "admin" ? (
                  <span className="flex flex-wrap gap-1.5">
                    <button className={smallButton} type="button" onClick={() => setRightsFor(user.id)}>Իրավունքներ</button>
                    <ActionButton intent="site-member" userId={user.id} danger>Հանել</ActionButton>
                  </span>
                ) : <ActionButton intent="site-admin" userId={user.id}>Դարձնել ադմին</ActionButton>}
              </li>
              );
            })}
          </ul>
          {rightsPerson ? (
            <AdminRightsDialog person={{ id: rightsPerson.id, displayName: rightsPerson.displayName, owner: rightsPerson.owner === 1, permissions: parsePermissions(rightsPerson.permissions) }}
              permissions={ADMIN_PERMISSIONS} onClose={closeRights} />
          ) : null}
        </section>

        {sync ? (
          <section className={panelSection + " grid gap-2"}>
            <h2 className="m-0 flex items-center gap-2 text-[1.0625rem]"><Activity aria-hidden="true" size={19} className="text-gold" /> Համաժամեցում</h2>
            <p className="m-0 text-[0.8125rem] text-muted">Կայքում՝ {sync.readyMaterials} նյութ{sync.pendingFailures > 0 ? ` · ${sync.pendingFailures} չստացված ֆայլ` : ""}</p>
            {sync.lastRun ? (
              <p className="m-0 text-[0.8125rem] text-muted">
                Վերջին համաժամեցումը՝ {formatYerevanDateTime(sync.lastRun.startedAt)} · {sync.lastRun.status === "complete" ? "հաջող" : sync.lastRun.status === "running" ? "ընթացքում" : "սխալներով"}
              </p>
            ) : null}
          </section>
        ) : null}
      </div>
    </PageShell>
  );
}

const PLATFORM_NAMES: Record<Platform, string> = { ios: "iPhone / iPad", android: "Android", windows: "Windows", macos: "Mac", linux: "Linux", other: "Այլ" };

function Stat({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="grid gap-0.5 rounded-button border border-edge bg-subtle px-3 py-2.5">
      <span className="text-[0.7188rem] text-muted">{label}</span>
      <strong className="text-[1.375rem] leading-tight text-ink tabular-nums">{value}</strong>
      {note ? <span className="text-[0.6875rem] text-faint">{note}</span> : null}
    </div>
  );
}

/** Accounts (Telegram / Google) and the devices that visited, with the way to the full lists. */
function SiteStats({ stats }: { stats: NonNullable<Route.ComponentProps["loaderData"]["stats"]> }) {
  const deviceTotal = stats.devices.reduce((sum, row) => sum + row.count, 0);
  return (
    <section className={panelSection + " grid gap-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 flex items-center gap-2 text-[1.0625rem]"><Users aria-hidden="true" size={19} className="text-gold" /> Օգտատերեր</h2>
        <Link className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[rgb(217_181_111/40%)] px-3.5 text-[0.7812rem] font-bold text-gold-bright no-underline" to="/admin/people">Բոլորը, որոնում, Excel →</Link>
      </div>
      <div className="grid grid-cols-2 gap-2 min-[620px]:grid-cols-4">
        <Stat label="Գրանցված" value={stats.accounts.total} note={`+${stats.accounts.week} այս շաբաթ`} />
        <Stat label="Telegram-ով" value={stats.accounts.telegram} />
        <Stat label="Google-ով" value={stats.accounts.google} />
        <Stat label="Այցելած սարքեր" value={stats.visitors.total} note="հին հաշվարկ, ռոբոտներով" />
      </div>

      {stats.real ? <RealVisitors stats={stats.real} /> : null}

      <div className="grid gap-2">
        <h3 className="m-0 flex items-center gap-2 text-[0.875rem]"><MonitorSmartphone aria-hidden="true" size={16} className="text-gold" /> Սարքեր</h3>
        {deviceTotal === 0 ? <p className="m-0 text-[0.7812rem] text-faint">Դեռ տվյալ չկա։</p> : (
          <ul className="m-0 grid list-none gap-1.5 p-0">
            {stats.devices.map((row) => (
              <li key={row.platform} className="grid grid-cols-[110px_1fr_auto] items-center gap-2.5 text-[0.7812rem]">
                <span className="text-ink">{PLATFORM_NAMES[row.platform]}</span>
                <span className="h-2.5 overflow-hidden rounded-full bg-subtle"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#b07d2e,#e2c27e)]" style={{ width: `${Math.max(3, (row.count / deviceTotal) * 100)}%` }} /></span>
                <span className="tabular-nums text-muted">{row.count} · {Math.round((row.count / deviceTotal) * 100)}%{row.telegram ? ` · ${row.telegram} Telegram-ում` : ""}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {stats.places ? <VisitorMap stats={stats.places} /> : null}

      {stats.bots ? <BotVisits stats={stats.bots} /> : null}

    </section>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} />;
}
