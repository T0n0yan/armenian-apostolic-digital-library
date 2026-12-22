import { env } from "cloudflare:workers";
import { ChevronRight, Download, Upload } from "lucide-react";
import { Form, Link, useNavigation } from "react-router";

import type { Route } from "./+types/admin-texts";
import { requireOwner, requireSameOrigin } from "../auth/admin.server";
import { RouteErrorPage } from "../components/error-page";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { panelSection, primaryButton } from "../components/ui-styles";
import { EDIT_GROUPS } from "../data/content-edit-groups";
import { importContent, loadTextEdits, type ContentExport } from "../data/content-edits.server";

export function meta() {
  return [{ title: "Տեքստերի խմբագրում — Կառավարում" }, { name: "robots", content: "noindex, nofollow" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireOwner(request, env.DB);
  const edits = await loadTextEdits(env.DB, "");
  const groups = EDIT_GROUPS.map((group) => ({
    prefix: group.prefix, title: group.title,
    items: group.items.map((item) => ({ key: `${group.prefix}${item.id}`, title: item.title, edited: Boolean(edits[`${group.prefix}${item.id}`]) })),
  }));
  return { groups };
}

export async function action({ request }: Route.ActionArgs) {
  await requireOwner(request, env.DB);
  requireSameOrigin(request);
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || !file.size) return { error: "Ընտրեք ֆայլը։" };
  try {
    const count = await importContent(env.DB, JSON.parse(await file.text()) as ContentExport);
    return { imported: count };
  } catch (error) {
    return { error: `Չստացվեց. ${error instanceof Error ? error.message : "ֆայլը սխալ է"}` };
  }
}

export default function AdminTexts({ loaderData, actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  return (
    <PageShell>
      <SiteNav />
      <PageHeader showSearch={false} backTo="/admin/guides" backLabel="Կարգեր և վարքեր" title="Տեքստերի խմբագրում" />
      <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <section className={`${panelSection} grid gap-2 text-[0.875rem] leading-relaxed text-muted`}>
          <p className="m-0">Այստեղ փոխվում են «Կարգեր և վարքեր»-ի այն տեքստերը, որոնք ուղեցույցներում չեն. բաժինների անունները, «Ի՞նչ անել, երբ…» իրավիճակները, «Վարք եկեղեցում» թեմաները և 3D սպասքի նկարագրությունները։ Պահպանելուց հետո էջում երևում է անմիջապես։</p>
          <p className="m-0">Ուղեցույցները (խորհուրդներ, ծիսակարգեր, սպասք…)՝ <Link className="text-gold-bright" to="/admin/guides">Կարգեր և վարքեր</Link>, հարցերը՝ <Link className="text-gold-bright" to="/admin/questions">Հարց ու պատասխան</Link>։ Ամեն էջում ձեզ համար կա «✎ Խմբագրել» հղում։</p>
        </section>

        {loaderData.groups.map((group) => (
          <section key={group.prefix} className="grid gap-2">
            <h2 className="m-0 text-sm font-semibold text-gold">{group.title}</h2>
            <ul className="m-0 grid list-none gap-2 p-0 min-[560px]:grid-cols-2">
              {group.items.map((item) => (
                <li key={item.key}>
                  <Link className={`${panelSection} flex items-center justify-between gap-3 !p-3.5 text-inherit no-underline`} to={`/admin/texts/${encodeURIComponent(item.key)}`}>
                    <span className="grid gap-0.5"><strong className="text-[0.9375rem] leading-snug">{item.title}</strong>{item.edited ? <span className="text-[0.75rem] text-gold-bright">Փոխված է</span> : null}</span>
                    <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-faint" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <section className={`${panelSection} grid gap-3`}>
          <h2 className="m-0 text-[1rem] font-bold">Տեղափոխել այլ կայք (staging → apostolic.am)</h2>
          <p className="m-0 text-[0.8438rem] leading-relaxed text-muted">1. Այստեղ (staging-ում) սեղմեք «Ներբեռնել»՝ կստանաք մեկ ֆայլ բոլոր տեքստերով (ուղեցույցներ, հարցեր, ձեր խմբագրումները)։ 2. apostolic.am-ի նույն էջում ընտրեք այդ ֆայլը և սեղմեք «Ներմուծել»։ Նույն անունով տեքստերը կփոխարինվեն, մնացածը կմնան։</p>
          <a className={`${primaryButton} w-fit`} href="/admin/texts/export" download><Download aria-hidden="true" size={16} />Ներբեռնել բոլոր տեքստերը</a>
          <Form method="post" encType="multipart/form-data" className="grid gap-2">
            <input className="text-[0.8438rem]" type="file" name="file" accept="application/json,.json" required />
            <button className={`${primaryButton} w-fit`} type="submit" disabled={busy}><Upload aria-hidden="true" size={16} />{busy ? "Ներմուծվում է…" : "Ներմուծել"}</button>
          </Form>
          {actionData && "imported" in actionData ? <p className="m-0 text-[0.8438rem] text-success">Ներմուծվեց {actionData.imported} տող։</p> : null}
          {actionData && "error" in actionData ? <p className="m-0 text-[0.8438rem] text-danger">{actionData.error}</p> : null}
        </section>
      </div>
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} />;
}

// Ինչ է անում այս ֆայլը. /admin/texts. տիրոջ խմբագրելի տեքստերի ցանկը և բոլոր տեքստերի ներբեռնում/ներմուծում (staging → production)։
