import { env } from "cloudflare:workers";
import { ExternalLink, RotateCcw, Save } from "lucide-react";
import { Form, Link, redirect, useNavigation } from "react-router";

import type { Route } from "./+types/admin-text";
import { requireOwner, requireSameOrigin } from "../auth/admin.server";
import { RouteErrorPage } from "../components/error-page";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { fieldControl, fieldLabel, panelSection, primaryButton } from "../components/ui-styles";
import { findEditItem } from "../data/content-edit-groups";
import { loadTextEdits, saveTextEdit } from "../data/content-edits.server";
import { textFields, type TextEdit, type TextField } from "../utils/content-edits";

export function meta() {
  return [{ title: "Տեքստի խմբագրում — Կառավարում" }, { name: "robots", content: "noindex, nofollow" }];
}

const APPENDED = /^(.*)\.\+\d*$/u;

/** Խմբագրիչի դաշտերը. կոդի տեքստը, վրան՝ տիրոջ փոփոխությունը, ցուցակի վերջում՝ ավելացված տողերը։ */
function formFields(value: unknown, edit: TextEdit): TextField[] {
  return textFields(value).flatMap((field) => {
    if (!field.addable) return [{ ...field, value: edit[field.path] ?? field.value }];
    const parent = field.path.replace(APPENDED, "$1");
    const added = Object.entries(edit).filter(([path]) => path !== field.path && path.replace(APPENDED, "$1") === parent && APPENDED.test(path));
    return [...added.map(([path, text]) => ({ ...field, path, value: text, addable: false, label: field.label })), field];
  });
}

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireOwner(request, env.DB);
  const found = findEditItem(params.key);
  if (!found) throw redirect("/admin/texts");
  const edit = (await loadTextEdits(env.DB, params.key))[params.key] ?? {};
  const notes = (found.item.value as { check?: string[] }).check ?? [];
  return { notes, key: params.key, title: found.item.title, group: found.group.title, page: found.item.page, fields: formFields(found.item.value, edit), edited: Object.keys(edit).length > 0 };
}

export async function action({ request, params }: Route.ActionArgs) {
  const admin = await requireOwner(request, env.DB);
  requireSameOrigin(request);
  const found = findEditItem(params.key);
  if (!found) throw redirect("/admin/texts");
  const form = await request.formData();
  if (form.get("intent") === "reset") {
    await saveTextEdit(env.DB, params.key, {}, admin.email);
    return { saved: true, reset: true };
  }
  const base = new Map(textFields(found.item.value).filter((field) => !field.addable).map((field) => [field.path, field.value]));
  const edit: TextEdit = {};
  let added = 0;
  for (const [path, raw] of form.entries()) {
    if (typeof raw !== "string" || path === "intent") continue;
    const value = raw.replace(/\r\n/gu, "\n").trim();
    if (base.has(path)) { if (value !== base.get(path)) edit[path] = value; continue; }
    const parent = APPENDED.exec(path)?.[1];
    if (parent && value) edit[`${parent}.+${added++}`] = value;
  }
  await saveTextEdit(env.DB, params.key, edit, admin.email);
  return { saved: true, reset: false };
}

export default function AdminText({ loaderData, actionData }: Route.ComponentProps) {
  const busy = useNavigation().state !== "idle";
  const { key, title, group, page, fields, edited, notes } = loaderData;
  return (
    <PageShell>
      <SiteNav />
      <PageHeader showSearch={false} backTo="/admin/texts" backLabel="Տեքստեր" title={title} />
      <Form method="post" key={`${key}-${fields.map((field) => field.value).join("").length}`} className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <section className={`${panelSection} grid gap-1.5 text-[0.8438rem] text-muted`}>
          <span>{group}</span>
          <Link className="inline-flex w-fit items-center gap-1 font-semibold text-gold-bright" to={page}><ExternalLink aria-hidden="true" size={14} />Բացել էջը</Link>
          <span>Տողը ջնջելու համար դատարկեք դաշտը։ Նոր տող ավելացնելու համար գրեք ցուցակի վերջին՝ «նոր տող» դաշտում։</span>
        </section>
        {notes.length ? (
          <section className={`${panelSection} grid gap-2 text-[0.8438rem] leading-relaxed text-ink`}>
            <h2 className="m-0 text-[1rem] font-bold">Ներքին նշումներ (երևում են միայն ձեզ)</h2>
            <ul className="m-0 grid list-disc gap-1.5 pl-5">{notes.map((note) => <li key={note}>{note}</li>)}</ul>
          </section>
        ) : null}
        <section className={`${panelSection} grid gap-3`}>
          {fields.map((field) => (
            <label key={field.path} className="grid gap-1">
              <span className={fieldLabel}>{field.label || field.path}</span>
              {field.long
                ? <textarea className={`${fieldControl} min-h-[110px] resize-y leading-relaxed`} name={field.path} defaultValue={field.value} />
                : <input className={fieldControl} name={field.path} defaultValue={field.value} placeholder={field.addable ? "Նոր տող (ըստ ցանկության)" : undefined} />}
            </label>
          ))}
        </section>
        <div className="flex flex-wrap items-center gap-3">
          <button className={primaryButton} type="submit" disabled={busy}><Save aria-hidden="true" size={16} />{busy ? "Պահպանվում է…" : "Պահպանել"}</button>
          {edited ? <button className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-edge bg-subtle px-4 text-[0.8438rem] font-semibold text-ink" type="submit" name="intent" value="reset" formNoValidate><RotateCcw aria-hidden="true" size={15} />Վերադարձնել սկզբնականը</button> : null}
          {actionData?.saved ? <span className="text-[0.8438rem] text-success">{actionData.reset ? "Վերադարձվեց սկզբնականին։" : "Պահպանվեց. էջում արդեն երևում է։"}</span> : null}
        </div>
      </Form>
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} />;
}

// Ինչ է անում այս ֆայլը. /admin/texts/:key. մեկ առարկայի (իրավիճակ, «Վարք եկեղեցում» թեմա, բաժին) բոլոր տեքստերի խմբագրումը (միայն տիրոջ համար)։
