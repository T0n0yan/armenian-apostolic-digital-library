// Արտաքին հղումների ստուգման արդյունքները տիրոջ համար (app/data/link-guard.server.ts)։ Բովանդակությունը
// այստեղից չի փոխվում. տերը միայն հաստատում է կայքը կամ ինքն է ուղղում նյութը։
import { env } from "cloudflare:workers";
import { ExternalLink, Eye, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { data, Form, Link, redirect, useNavigation } from "react-router";

import type { Route } from "./+types/admin-links";
import { requireOwner, requireSameOrigin } from "../auth/admin.server";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { primaryButton } from "../components/ui-styles";
import { approveCleanDomains, approveDomain, listLinkReport } from "../data/link-guard.server";
import { startLinkCheck } from "../data/clock.server";
import { formatYerevanDateTime } from "../utils/armenian-date";
import { useScrollLock } from "../utils/scroll-lock";
import { STATUS_LABELS } from "../utils/link-guard";

export function meta() { return [{ title: "Արտաքին հղումներ — Apostolic.am" }, { name: "robots", content: "noindex, nofollow" }]; }
export function headers() { return { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" }; }

export async function loader({ request }: Route.LoaderArgs) {
  await requireOwner(request, env.DB);
  return data({ domains: await listLinkReport(env.DB), started: new URL(request.url).searchParams.has("started") }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function action({ request }: Route.ActionArgs) {
  await requireOwner(request, env.DB);
  requireSameOrigin(request);
  const form = await request.formData();
  const intent = form.get("intent");
  const domain = String(form.get("domain") ?? "").slice(0, 253);
  if (intent === "check") await startLinkCheck();
  else if (intent === "approve-clean") await approveCleanDomains(env.DB);
  else if ((intent === "approve" || intent === "unapprove") && domain) await approveDomain(env.DB, domain, intent === "approve");
  return redirect(intent === "check" ? "/admin/links?started=1" : "/admin/links");
}

function problemText(problem: string, status: string) {
  if (problem === "unapproved") return "Նոր կայք. ստուգեք և հաստատեք";
  return STATUS_LABELS[status] ?? status;
}

type Preview = { domain: string; url: string; title: string; frameOk: number | null };

/** Կայքը մեր էջի ներսում. sandbox-ը թույլ չի տալիս դուրս տանել կամ նոր պատուհան բացել։ */
function PreviewDialog({ preview, onClose }: { preview: Preview; onClose: () => void }) {
  useScrollLock(true);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const src = preview.url.replace(/^http:\/\//iu, "https://");
  return createPortal(
    <div className="fixed inset-0 z-[2100] grid place-items-center bg-[rgb(8_4_10/70%)] p-3" role="dialog" aria-modal="true" aria-labelledby="preview-title" onClick={onClose}>
      <div className="paper-sheet grid h-[88svh] w-full max-w-[1100px] grid-rows-[auto_1fr] gap-2 rounded-card border border-edge p-3 shadow-float" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-2">
          <div className="grid min-w-0 gap-0.5">
            <h2 className="m-0 truncate text-[1rem] font-bold text-ink" id="preview-title">{preview.title || preview.domain}</h2>
            <span className="truncate text-[0.7812rem] text-muted">{src}</span>
          </div>
          <button className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-subtle text-muted" type="button" onClick={onClose} aria-label="Փակել"><X aria-hidden="true" size={18} /></button>
        </div>
        {preview.frameOk === 0
          ? <div className="grid place-items-center rounded-button border border-edge bg-subtle p-6 text-center">
              <p className="m-0 max-w-[460px]">Այս կայքը թույլ չի տալիս իրեն ցույց տալ ուրիշ կայքի ներսում։ Ստուգումը ցույց տվեց, որ այն մաքուր է. եթե ուզում եք նայել, բացեք նոր ներդիրում՝ <a className="text-gold-bright" href={src} target="_blank" rel="noopener noreferrer">{preview.domain} ↗</a></p>
            </div>
          : <iframe className="size-full rounded-button border border-edge bg-white" src={src} title={preview.title || preview.domain}
              sandbox="allow-scripts allow-same-origin allow-forms" referrerPolicy="no-referrer" />}
      </div>
    </div>,
    document.body,
  );
}

export default function AdminLinks({ loaderData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  const [preview, setPreview] = useState<Preview | null>(null);
  const problems = loaderData.domains.filter((row) => row.problem && row.problem !== "unapproved").length;
  const cleanNew = loaderData.domains.filter((row) => row.problem === "unapproved").length;
  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/admin/usage" backLabel="Կայքի վիճակը" title="Արտաքին հղումներ" />
      <div className="my-4 grid gap-3">
        <p className="m-0">Ամեն կիրակի կայքը ստուգում է նյութերի և սրբավայրերի բոլոր արտաքին կայքերը՝ ամեն կայք մեկ անգամ։ Եթե կայքը տանում է ուրիշ տեղ, չի բացվում (դոմենի ժամկետը կարող է անցած լինել) կամ նման է վաճառվող/անպատշաճ էջի, բոտը նամակ է գրում ձեզ Telegram-ում և թիմի խմբում։</p>
        <p className="m-0">Ինքնուրույն ոչինչ չի փոխվում։ «Նայել»-ով կայքը երևում է այստեղ՝ առանց էջից դուրս գալու։ Հաստատածից հետո, եթե կայքի վիճակը փոխվի, նորից կնշվի։</p>
        <div className="flex flex-wrap gap-2">
          <Form method="post"><button className={primaryButton} type="submit" name="intent" value="check" disabled={busy}>Ստուգել հիմա</button></Form>
          {cleanNew > 0 && <Form method="post"><button className={primaryButton} type="submit" name="intent" value="approve-clean" disabled={busy}>Հաստատել բոլոր մաքուր կայքերը ({cleanNew})</button></Form>}
        </div>
        {loaderData.started && <p className="m-0 text-faint">Ստուգումը սկսվեց. մեկ-երկու րոպեից թարմացրեք էջը։</p>}
        <p className="m-0">{loaderData.domains.length} կայք. {problems ? `${problems}-ը՝ ուշադրության կարոտ` : "կասկածելի կայք չկա"}{cleanNew ? `, ${cleanNew}-ը՝ մաքուր, բայց դեռ չհաստատված` : ""}։</p>
      </div>
      {!loaderData.domains.length && <p>Դեռ ստուգում չի եղել։ Սեղմեք «Ստուգել հիմա»։</p>}
      <ul className="my-4 grid list-none gap-3 p-0">
        {loaderData.domains.map((row) => {
          const danger = Boolean(row.problem) && row.problem !== "unapproved";
          const clean = row.status === "ok" && !danger;
          const first = row.links[0]?.url ?? `https://${row.domain}/`;
          return (
            <li key={row.domain} className="paper-panel grid gap-2 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="grid min-w-0 gap-0.5">
                  <strong className="break-all">{row.domain}</strong>
                  {row.page_title && <span className="text-[0.8125rem] text-muted">«{row.page_title}»</span>}
                </div>
                <span className={danger ? "text-danger" : row.problem ? "text-gold-bright" : "text-faint"}>{danger ? `⚠ ${problemText(row.problem, row.status)}` : row.problem ? "Նոր կայք. նայեք և հաստատեք" : row.approved ? "✓ Հաստատված" : STATUS_LABELS[row.status]}</span>
              </div>
              {clean && <p className="m-0 text-[0.8125rem] text-[#3f8f5a]">✓ Մաքուր է. ուրիշ տեղ չի տանում, վաճառքի/պոռնո/կազինո նշաններ չկան</p>}
              {row.target && <p className="m-0 break-all text-[0.8125rem]">Տանում է՝ <strong>{row.target}</strong> ({row.detail})</p>}
              {!row.target && row.detail && !clean && <p className="m-0 break-all text-[0.8125rem] text-faint">{row.detail}</p>}
              <p className="m-0 text-[0.8125rem] text-faint">{row.link_count} հղում · վերջին ստուգումը՝ {row.checked_at ? formatYerevanDateTime(row.checked_at) : "դեռ չի եղել"}</p>
              <details>
                <summary className="cursor-pointer text-[0.8125rem] text-gold-bright">Որտեղ են հղումները</summary>
                <ul className="mt-2 grid gap-1 pl-4 text-[0.8125rem]">
                  {row.links.map((link) => (
                    <li key={`${link.url}\n${link.source}`} className="break-all">
                      <Link className="text-gold-bright" to={link.path}>{link.title || link.path}</Link> — {danger ? link.url : <a className="text-gold-bright" href={link.url} target="_blank" rel="noopener noreferrer">{link.url} <ExternalLink aria-hidden="true" size={12} className="inline" /></a>}
                    </li>
                  ))}
                </ul>
              </details>
              <div className="flex flex-wrap items-center gap-4">
                {!danger && <button className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-[0.8125rem] text-gold-bright underline" type="button"
                  onClick={() => setPreview({ domain: row.domain, url: first, title: row.page_title, frameOk: row.frame_ok })}><Eye aria-hidden="true" size={14} />Նայել</button>}
                <Form method="post">
                  <input type="hidden" name="domain" value={row.domain} />
                  {row.approved && !row.problem
                    ? <button className="cursor-pointer text-[0.8125rem] text-faint underline" type="submit" name="intent" value="unapprove" disabled={busy}>Հանել հաստատումը</button>
                    : <button className="cursor-pointer text-[0.8125rem] text-gold-bright underline" type="submit" name="intent" value="approve" disabled={busy || row.status === "new"}>Հաստատել այս վիճակով</button>}
                </Form>
              </div>
            </li>
          );
        })}
      </ul>
      {preview && <PreviewDialog preview={preview} onClose={() => setPreview(null)} />}
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. ադմինի /admin/links էջը՝ արտաքին հղումների ստուգման արդյունքը։
