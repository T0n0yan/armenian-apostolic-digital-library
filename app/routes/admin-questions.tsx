import { env } from "cloudflare:workers";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Form, Link, useNavigation } from "react-router";

import type { Route } from "./+types/admin-questions";
import { requirePermission, requireSameOrigin } from "../auth/admin.server";
import { guidesAdmin } from "../auth/guides-admin.server";
import { RouteErrorPage } from "../components/error-page";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { fieldControl, fieldLabel, panelSection, primaryButton } from "../components/ui-styles";
import { deleteQuestion, forgetMiss, listQuestions, listSubmissions, saveQuestion, setSubmission, topMisses } from "../data/questions.server";
import { listChurchAudio } from "../data/liturgy-text.server";
import { ChurchAudioUpload } from "../components/church-audio-upload";
import { LinksEditor } from "../components/links-editor";
import { GUIDE_STATUSES, normalizeLinks, parseJson, type GuideLink, type GuideStatus } from "../utils/guides";
import { isQuestionTopic, QUESTION_TOPICS, type GuideQuestion, type QuestionTopic } from "../utils/questions";

export function meta() {
  return [{ title: "Հարց ու պատասխան — Կառավարում" }, { name: "robots", content: "noindex, nofollow" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await guidesAdmin(request);
  const [questions, misses, submissions, videos] = await Promise.all([listQuestions(env.DB, true), topMisses(env.DB), listSubmissions(env.DB), listChurchAudio(env.DB, "qvideo-")]);
  return { questions, misses, submissions, videos: Object.fromEntries(videos) };
}

export async function action({ request }: Route.ActionArgs) {
  const admin = await requirePermission(request, env.DB, "guides");
  requireSameOrigin(request);
  const form = await request.formData();
  const intent = form.get("intent");
  const id = Number(form.get("id")) || undefined;
  if (intent === "forget") { await forgetMiss(env.DB, String(form.get("query") ?? "")); return { ok: true }; }
  if (intent === "delete" && id) { await deleteQuestion(env.DB, id); return { ok: true }; }
  if ((intent === "submission-done" || intent === "submission-delete") && id) { await setSubmission(env.DB, id, intent === "submission-done" ? "done" : "delete"); return { ok: true }; }
  const topic = form.get("topic"), status = String(form.get("status"));
  const question = String(form.get("question") ?? "").trim().slice(0, 300);
  const answer = String(form.get("answer") ?? "").trim().slice(0, 8000);
  if (!isQuestionTopic(topic) || !question) return { error: "Թեման և հարցը պարտադիր են։" };
  await saveQuestion(env.DB, {
    id, topic, question, answer, links: normalizeLinks(parseJson(String(form.get("links") ?? "[]"))), sort: Math.max(0, Math.min(9999, Number(form.get("sort")) || 0)),
    status: (status in GUIDE_STATUSES ? status : "draft") as GuideStatus,
  }, admin.email);
  return { ok: true };
}

const small = "inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-full border border-edge bg-subtle px-3 text-[0.7812rem] font-bold text-ink";
const area = `${fieldControl} min-h-[96px] resize-y leading-relaxed`;

function QuestionForm({ item, prefill = "", video, onDone }: { item?: GuideQuestion; prefill?: string; video?: { url: string; size: number } | null; onDone?: () => void }) {
  const busy = useNavigation().state !== "idle";
  const [links, setLinks] = useState<GuideLink[]>(item?.links ?? []);
  return (
    <div className={`${panelSection} grid gap-3`}>
    <Form method="post" className="grid gap-3" onSubmit={() => onDone?.()}>
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <input type="hidden" name="links" value={JSON.stringify(links)} />
      <div className="grid gap-3 min-[560px]:grid-cols-3">
        <label className={fieldLabel}>Թեմա
          <select className={fieldControl} name="topic" defaultValue={item?.topic ?? "faith"}>
            {(Object.keys(QUESTION_TOPICS) as QuestionTopic[]).map((topic) => <option key={topic} value={topic}>{QUESTION_TOPICS[topic]}</option>)}
          </select>
        </label>
        <label className={fieldLabel}>Կարգավիճակ
          <select className={fieldControl} name="status" defaultValue={item?.status ?? "draft"}>
            {(Object.keys(GUIDE_STATUSES) as GuideStatus[]).map((status) => <option key={status} value={status}>{GUIDE_STATUSES[status]}</option>)}
          </select>
        </label>
        <label className={fieldLabel}>Կարգը<input className={fieldControl} name="sort" type="number" min={0} max={9999} defaultValue={item?.sort ?? 100} /></label>
      </div>
      <label className={fieldLabel}>Հարց<input className={fieldControl} name="question" defaultValue={item?.question ?? prefill} required maxLength={300} /></label>
      <label className={fieldLabel}>Պատասխան<textarea className={area} name="answer" defaultValue={item?.answer ?? ""} /></label>
      <LinksEditor links={links} onChange={setLinks} />
      <div className="flex flex-wrap gap-2">
        <button className={`${primaryButton} w-fit`} type="submit" name="intent" value="save" disabled={busy}>{item ? "Պահել" : "Ավելացնել"}</button>
        {item ? <button className={small} type="submit" name="intent" value="delete" formNoValidate onClick={(event) => { if (!confirm("Ջնջե՞լ հարցը")) event.preventDefault(); }}><Trash2 aria-hidden="true" size={14} />Ջնջել</button> : null}
      </div>
    </Form>
    {item ? <div className="grid gap-1.5"><span className="text-[0.8125rem] font-[720]">Տեսանյութ պատասխանի համար</span><ChurchAudioUpload id={`qvideo-${item.id}`} audio={video ?? null} video /></div> : <p className="m-0 text-[0.7812rem] text-muted">Տեսանյութը՝ պահելուց հետո։</p>}
    </div>
  );
}

export default function AdminQuestions({ loaderData, actionData }: Route.ComponentProps) {
  const [editing, setEditing] = useState<number | null>(null);
  const [prefill, setPrefill] = useState<string | null>(null);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader showSearch={false} backTo="/admin/guides" backLabel="Կարգեր և վարքեր" title="Հարց ու պատասխան" />
      <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <p className="m-0 px-1 text-[0.875rem] text-muted">Էջը՝ <Link className="text-gold-bright" to="/church/questions">/church/questions</Link>։ «Սևագիր»-ը ընթերցողը չի տեսնում։</p>
        {actionData && "error" in actionData ? <p className="m-0 text-[0.8125rem] text-danger">{actionData.error}</p> : null}

        <section className={`${panelSection} grid gap-2`}>
          <h2 className="m-0 text-[1rem] font-bold">Ինչ էին փնտրում ու չգտան (90 օր)</h2>
          <p className="m-0 text-[0.8125rem] text-muted">Անանուն. պահվում է միայն բառը և օրը։ «Կարգեր» — /church-ի որոնում, «Գրադարան» — կայքի որոնում։</p>
          {loaderData.misses.length ? (
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {loaderData.misses.map((miss) => (
                <li key={`${miss.query}-${miss.source}`} className="flex flex-wrap items-center gap-2 border-t border-edge pt-1.5 text-[0.875rem]">
                  <strong className="min-w-0 flex-1 break-words">{miss.query}</strong>
                  <span className="text-[0.75rem] text-muted">{miss.source === "church" ? "Կարգեր" : "Գրադարան"} · {miss.total} անգամ · {miss.last}</span>
                  <button className={small} type="button" onClick={() => setPrefill(miss.query)}><Plus aria-hidden="true" size={13} />Հարց</button>
                  <Form method="post"><input type="hidden" name="query" value={miss.query} /><button className={small} type="submit" name="intent" value="forget" aria-label="Հեռացնել ցուցակից"><Trash2 aria-hidden="true" size={13} /></button></Form>
                </li>
              ))}
            </ul>
          ) : <p className="m-0 text-[0.875rem]">Դեռ ոչինչ։</p>}
        </section>

        <section className={`${panelSection} grid gap-2`}>
          <h2 className="m-0 text-[1rem] font-bold">Ընթերցողների հարցերը ({loaderData.submissions.filter((item) => item.status === "new").length} նոր)</h2>
          <p className="m-0 text-[0.8125rem] text-muted">Գրված են /church/questions էջի ձևով։ Կապը՝ միայն եթե մարդը ինքը գրել է։ Պահվում են 1 տարի։</p>
          {loaderData.submissions.length ? (
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {loaderData.submissions.map((item) => (
                <li key={item.id} className={`grid gap-1 border-t border-edge pt-1.5 text-[0.875rem] ${item.status === "done" ? "opacity-60" : ""}`}>
                  <span className="whitespace-pre-line break-words">{item.question}</span>
                  <span className="text-[0.75rem] text-muted">{item.createdAt.slice(0, 10)}{item.contact ? ` · կապ՝ ${item.contact}` : ""}{item.status === "done" ? " · արված" : ""}</span>
                  <Form method="post" className="flex flex-wrap gap-1.5">
                    <input type="hidden" name="id" value={item.id} />
                    <button className={small} type="button" onClick={() => setPrefill(item.question.slice(0, 300))}><Plus aria-hidden="true" size={13} />Դարձնել հարց</button>
                    {item.status === "new" ? <button className={small} type="submit" name="intent" value="submission-done">Արված է</button> : null}
                    <button className={small} type="submit" name="intent" value="submission-delete" aria-label="Ջնջել"><Trash2 aria-hidden="true" size={13} /></button>
                  </Form>
                </li>
              ))}
            </ul>
          ) : <p className="m-0 text-[0.875rem]">Դեռ ոչինչ։</p>}
        </section>

        <h2 className="m-0 px-1 text-sm font-semibold tracking-normal text-gold">Նոր հարց</h2>
        <QuestionForm key={prefill ?? "new"} prefill={prefill ?? ""} onDone={() => setPrefill(null)} />

        <h2 className="m-0 px-1 text-sm font-semibold tracking-normal text-gold">Հարցեր ({loaderData.questions.length})</h2>
        {loaderData.questions.map((item) => editing === item.id
          ? <QuestionForm key={item.id} item={item} video={loaderData.videos[`qvideo-${item.id}`]} onDone={() => setEditing(null)} />
          : (
            <button key={item.id} type="button" className={`${panelSection} grid cursor-pointer gap-0.5 !p-3.5 text-left text-inherit`} onClick={() => setEditing(item.id)}>
              <strong className="text-[0.9375rem]">{item.question}</strong>
              <span className="text-[0.7812rem] text-muted">{QUESTION_TOPICS[item.topic]} · {GUIDE_STATUSES[item.status]}</span>
            </button>
          ))}
      </div>
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} />;
}
