// Արտաքին հղումների ստուգման արդյունքները տիրոջ համար (app/data/link-guard.server.ts)։ Բովանդակությունը
// այստեղից չի փոխվում. տերը միայն հաստատում է կայքը կամ ինքն է ուղղում նյութը։
import { env } from "cloudflare:workers";
import { data, Form, Link, redirect, useNavigation } from "react-router";

import type { Route } from "./+types/admin-links";
import { requireOwner, requireSameOrigin } from "../auth/admin.server";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { primaryButton } from "../components/ui-styles";
import { approveDomain, listLinkReport } from "../data/link-guard.server";
import { startLinkCheck } from "../data/clock.server";
import { formatYerevanDateTime } from "../utils/armenian-date";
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
  else if ((intent === "approve" || intent === "unapprove") && domain) await approveDomain(env.DB, domain, intent === "approve");
  return redirect(intent === "check" ? "/admin/links?started=1" : "/admin/links");
}

function problemText(problem: string, status: string) {
  if (problem === "unapproved") return "Նոր կայք. ստուգեք և հաստատեք";
  return STATUS_LABELS[status] ?? status;
}

export default function AdminLinks({ loaderData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  const problems = loaderData.domains.filter((row) => row.problem).length;
  return (
    <PageShell width="admin">
      <SiteNav />
      <PageHeader backTo="/admin/usage" backLabel="Կայքի վիճակը" title="Արտաքին հղումներ" />
      <div className="my-4 grid gap-3">
        <p className="m-0">Ամեն կիրակի կայքը ստուգում է նյութերի և սրբավայրերի բոլոր արտաքին կայքերը՝ ամեն կայք մեկ անգամ։ Եթե կայքը տանում է ուրիշ տեղ, չի բացվում (դոմենի ժամկետը կարող է անցած լինել) կամ նման է վաճառվող/անպատշաճ էջի, բոտը նամակ է գրում ձեզ Telegram-ում և թիմի խմբում։</p>
        <p className="m-0">Ինքնուրույն ոչինչ չի փոխվում։ Լավ կայքը հաստատեք «Հաստատել» կոճակով. եթե հետո նրա վիճակը փոխվի, նորից կնշվի։</p>
        <Form method="post"><button className={primaryButton} type="submit" name="intent" value="check" disabled={busy}>Ստուգել հիմա</button></Form>
        {loaderData.started && <p className="m-0 text-faint">Ստուգումը սկսվեց. մի քանի րոպեից թարմացրեք էջը։</p>}
        <p className="m-0">{loaderData.domains.length} կայք, որից {problems}-ը՝ ուշադրության կարոտ։</p>
      </div>
      {!loaderData.domains.length && <p>Դեռ ստուգում չի եղել։ Սեղմեք «Ստուգել հիմա»։</p>}
      <ul className="my-4 grid list-none gap-3 p-0">
        {loaderData.domains.map((row) => (
          <li key={row.domain} className="paper-panel grid gap-2 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <strong className="break-all">{row.domain}</strong>
              <span className={row.problem ? "text-danger" : "text-faint"}>{row.problem ? `⚠ ${problemText(row.problem, row.status)}` : row.approved ? "✓ Հաստատված" : STATUS_LABELS[row.status]}</span>
            </div>
            {row.target && <p className="m-0 break-all text-[13px]">Տանում է՝ <strong>{row.target}</strong> ({row.detail})</p>}
            {!row.target && row.detail && <p className="m-0 break-all text-[13px] text-faint">{row.detail}</p>}
            <p className="m-0 text-[13px] text-faint">{row.link_count} հղում · վերջին ստուգումը՝ {row.checked_at ? formatYerevanDateTime(row.checked_at) : "դեռ չի եղել"}</p>
            <details>
              <summary className="cursor-pointer text-[13px] text-gold-bright">Որտեղ են հղումները</summary>
              <ul className="mt-2 grid gap-1 pl-4 text-[13px]">
                {row.links.map((link) => (
                  <li key={`${link.url}\n${link.source}`} className="break-all">
                    <Link className="text-gold-bright" to={link.path}>{link.title || link.path}</Link> — {link.url}
                  </li>
                ))}
              </ul>
            </details>
            <Form method="post">
              <input type="hidden" name="domain" value={row.domain} />
              {row.approved && !row.problem
                ? <button className="cursor-pointer text-[13px] text-faint underline" type="submit" name="intent" value="unapprove" disabled={busy}>Հանել հաստատումը</button>
                : <button className="cursor-pointer text-[13px] text-gold-bright underline" type="submit" name="intent" value="approve" disabled={busy || row.status === "new"}>Հաստատել այս վիճակով</button>}
            </Form>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
