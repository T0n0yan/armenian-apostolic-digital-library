import { env } from "cloudflare:workers";
import { useFindFlash } from "../utils/find-flash";
import { onSummaryClick } from "../utils/smooth-details";
import { ChevronDown, MessageCircleQuestion, Pencil, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useFetcher, useLocation } from "react-router";
import type { Route } from "./+types/church-questions";
import { can, getOptionalTelegramAdmin } from "../auth/admin.server";
import { useChurchSearchSheet } from "../components/church-search";
import { useChurchFind } from "../components/church/search-hooks";
import { card, groupTitle } from "../components/etiquette-ui";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { CHURCH_TITLE } from "../data/church";
import { addSubmission, listQuestions } from "../data/questions.server";
import { notifyClergyQuestion } from "../data/clergy-questions-notify.server";
import { emailTeam } from "../data/email.server";
import { listChurchAudio } from "../data/liturgy-text.server";
import { AnswerExtras } from "../components/answer-extras";
import { fieldControl, primaryButton } from "../components/ui-styles";
import { rateKey, tooMany, withinRateLimit, type RateLimiter } from "../utils/rate-limit";
import { ASK_URL, SUBMISSION_LIMITS } from "../utils/questions";
import { CHURCH_SECTIONS } from "../data/church-sections";
import { breadcrumbJsonLd, seoMeta } from "../utils/seo";
import { parseTelegramSearchQuery } from "../../shared/telegram-search";
import { TextWithLists } from "../components/text-with-lists";
import { LinkedQuestions } from "../components/church/linked-questions";
import { listLinkedQuestions } from "../data/linked-questions.server";

const TITLE = "Հաճախ տրվող հարցեր";

export function meta({}: Route.MetaArgs) {
  return seoMeta({
    title: `${TITLE}. ${CHURCH_TITLE} — Apostolic.am`,
    description: "Կարճ պատասխաններ հավատքի, խորհուրդների, Պատարագի, պահքի և ննջեցյալների մասին հաճախ տրվող հարցերին։",
    path: "/church/questions",
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: CHURCH_TITLE, path: "/church" }, { name: TITLE, path: "/church/questions" }])],
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const admin = await getOptionalTelegramAdmin(request, env.DB).catch(() => null);
  const [questions, media] = await Promise.all([listQuestions(env.DB), listChurchAudio(env.DB, "qvideo-").catch(() => new Map<string, { url: string }>())]);
  const videos = Object.fromEntries([...media].map(([id, file]) => [id.slice("qvideo-".length), file.url]));
  // Խմբերը՝ «Կարգեր և վարքեր»-ի 6 բաժնով (նույնը, ինչ բաժինների էջերում)
  const groups = CHURCH_SECTIONS.filter((section) => section.topics.length).map(({ key, title, topics }) => ({ key, title, topics }));
  // Մյուս էջերի հարցերը՝ առանձին «Բոլոր հարցերը» մասում (տիրոջ որոշում, 2026-12-15)
  const linked = await listLinkedQuestions(env.DB, questions.map((item) => item.question)).catch(() => []);
  return { questions, videos, groups, linked, editor: can(admin, "guides") };
}

/** Ընթերցողի հարցը՝ ադմինին (/admin/questions). անանուն, կապը՝ կամավոր։ */
export async function action({ request }: Route.ActionArgs) {
  if (request.headers.get("origin") && new URL(request.url).origin !== request.headers.get("origin")) return { ok: false, error: "Սխալ հարցում։" };
  if (!(await withinRateLimit((env as { WRITE_RATE_LIMIT?: RateLimiter }).WRITE_RATE_LIMIT, rateKey(request, "ask")))) throw tooMany();
  const form = await request.formData();
  const question = String(form.get("question") ?? "").trim();
  // Թակարդ բոտերի համար (մարդը այս դաշտը չի տեսնում)
  if (form.get("website")) return { ok: true };
  if (question.length < 5) return { ok: false, error: "Գրեք հարցը մի քանի բառով։" };
  const contact = String(form.get("contact") ?? "");
  await addSubmission(env.DB, question, contact);
  // Ծանուցում թիմին՝ Telegram («Հարցեր հոգևորականին» թեմա) և email (questions@), որ հարցը չմնա միայն /admin/questions-ում
  const note = `❓ Նոր հարց կայքից (/church/questions)\n\n${question.slice(0, 1500)}${contact.trim() ? `\n\nԿապ՝ ${contact.trim().slice(0, 120)}` : ""}\n\nՊատասխանել՝ /admin/questions`;
  await Promise.all([notifyClergyQuestion(note).catch(() => false), emailTeam("Նոր հարց հոգևորականին", note, contact).catch(() => false)]);
  return { ok: true };
}

const divider = "border-t border-[rgb(150_110_50/14%)]";

/** «Չգտա՞ք․ հարցրեք»՝ ձևը կայքում (հարցը գնում է ադմինին) կամ Telegram բոտը։ */
function AskBox() {
  const fetcher = useFetcher<typeof action>();
  const sent = fetcher.data?.ok === true;
  return (
    <section className={`${card} mt-6 grid gap-2.5 px-4 py-4`} id="ask">
      <h2 className="m-0 flex items-center gap-2 font-noto text-[17px] font-semibold text-gold-bright"><MessageCircleQuestion aria-hidden="true" size={19} />Չգտա՞ք․ հարցրեք</h2>
      {sent ? <p className="m-0 text-[14px] leading-relaxed text-ink">Շնորհակալություն, հարցը ստացանք։ Պատասխանը կավելացնենք այս էջում։</p> : (
        <fetcher.Form method="post" className="grid gap-2.5">
          <p className="m-0 text-[14px] leading-relaxed text-ink">Գրեք ձեր հարցը։ Պատասխանը կավելացնենք այստեղ, որ օգնի նաև ուրիշներին։ Անունը պետք չէ։</p>
          <textarea className={`${fieldControl} min-h-[96px] resize-y`} name="question" required minLength={5} maxLength={SUBMISSION_LIMITS.question} placeholder="Ձեր հարցը" aria-label="Ձեր հարցը" />
          <input className={fieldControl} name="contact" maxLength={SUBMISSION_LIMITS.contact} placeholder="Ինչպես պատասխանել ձեզ (կամավոր՝ Telegram կամ էլ. փոստ)" aria-label="Կապ (կամավոր)" />
          <input className="hidden" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
          {fetcher.data && !fetcher.data.ok ? <p className="m-0 text-[13px] text-danger">{fetcher.data.error}</p> : null}
          <button className={`${primaryButton} w-fit`} type="submit" disabled={fetcher.state !== "idle"}>{fetcher.state !== "idle" ? "Ուղարկվում է…" : "Ուղարկել հարցը"}</button>
        </fetcher.Form>
      )}
      <a className="w-fit text-[13px] font-semibold text-gold-bright" href={ASK_URL} target="_blank" rel="noreferrer">Կամ գրեք Telegram-ով →</a>
    </section>
  );
}

/** Հարց ու պատասխան կենտրոն՝ թեմաներով (տարբեր է /questions-ից, որը Աստվածաշնչի հարցերն են)։ */
export default function ChurchQuestions({ loaderData }: Route.ComponentProps) {
  const { questions, videos, groups, linked, editor } = loaderData;
  const [query, setQuery] = useState("");
  const location = useLocation();
  const hash = decodeURIComponent(location.hash.slice(1));
  // Որոնումից եկած՝ գտնված բառը մի պահ վառվում է և մարում (utils/find-flash.ts)
  useFindFlash(location.pathname, "main");
  const search = useChurchSearchSheet();
  // Նույն որոնումը, ինչ ամբողջ բաժնում (լատինատառ, արմատ, տառասխալ, հոմանիշներ). ինդեքսը բեռնվում է առաջին տառից
  const typed = Boolean(parseTelegramSearchQuery(query).normalized);
  const { result } = useChurchFind(query, typed);
  const shown = useMemo(() => {
    if (!typed) return questions;
    const found = new Set((result?.hits ?? []).flatMap((hit) => hit.doc.href.startsWith("/church/questions#q-") ? [hit.doc.href.slice("/church/questions#".length)] : []));
    return questions.filter((item) => found.has(`q-${item.id}`));
  }, [typed, result, questions]);
  const topics = groups.map(({ key, title, topics: keys }) => ({
    key, title, items: keys.flatMap((topic) => shown.filter((item) => item.topic === topic)),
  })).filter((group) => group.items.length);

  useEffect(() => {
    if (!hash.startsWith("q-")) return;
    const target = document.getElementById(hash);
    if (target instanceof HTMLDetailsElement) { target.open = true; target.scrollIntoView({ block: "center" }); }
  }, [hash]);

  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/church" backLabel={CHURCH_TITLE} title="" showSearch={false} />
      {search.sheet}
      <header className="mt-2 grid gap-1.5 px-1">
        <h1 className="m-0 font-noto text-[28px] leading-[36px] font-semibold tracking-[-0.3px] text-ink min-[560px]:text-[34px] min-[560px]:leading-[42px]">{TITLE}</h1>
        <p className="m-0 text-[14.5px] leading-[1.6] text-muted">Կարճ պատասխաններ հաճախ տրվող հարցերին։</p>
        {editor ? <Link className="inline-flex w-fit items-center gap-1 text-[13px] font-semibold text-gold-bright" to="/admin/questions"><Pencil aria-hidden="true" size={13} />Խմբագրել</Link> : null}
      </header>

      <label className="search-field mt-5 flex min-h-[52px] items-center gap-2.5 pr-2 pl-4">
        <Search aria-hidden="true" size={18} className="shrink-0 text-muted" />
        <span className="sr-only">Փնտրել հարցերում</span>
        <input className="min-w-0 flex-1 border-0 bg-transparent text-[16px] text-ink outline-none placeholder:text-faint" type="search" enterKeyHint="search"
          value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Օրինակ՝ կնքահայր, հաղորդություն" />
        {query ? <button type="button" className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink" onClick={() => setQuery("")} aria-label="Մաքրել"><X aria-hidden="true" size={17} /></button> : null}
      </label>

      {typed && !shown.length ? (
        <div className="mt-5 grid gap-2 px-1">
          <p className="m-0 text-base text-ink">Այս հարցերում «{query.trim()}» չգտանք։</p>
          <button type="button" className="search-field min-h-11 w-fit cursor-pointer rounded-full px-4 text-base font-semibold text-gold-bright" onClick={() => search.openWith(query.trim())}>Փնտրել ամբողջ բաժնում</button>
        </div>
      ) : topics.map(({ key, title, items }) => (
        <section key={key} className="mt-6 grid gap-2" aria-labelledby={`topic-${key}`}>
          <h2 className={groupTitle} id={`topic-${key}`}>{title}</h2>
          <div className={`${card} overflow-hidden px-1`}>
            {items.map((item, index) => (
              <details key={item.id} id={`q-${item.id}`} className={`group scroll-mt-24 ${index ? divider : ""}`}>
                <summary onClick={onSummaryClick} className="paper-row flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 text-[15px] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.question}
                  <ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
                </summary>
                <div className="grid gap-2 px-3 pb-3">
                  <TextWithLists className="reading-body text-[14.5px] leading-[1.65] text-ink" text={item.answer} />
                  <AnswerExtras links={item.links} video={videos[String(item.id)]} />
                  {item.status !== "published" ? <span className="w-fit rounded-chip bg-[rgb(178_72_63/12%)] px-2 py-0.5 text-[11.5px] font-bold text-danger">⚑ Ճշտել · Ստուգման մեջ</span> : null}
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}

      <LinkedQuestions groups={linked} query={query} />

      <AskBox />
      <p className="mx-auto mt-6 mb-0 max-w-[560px] text-center text-[12.5px] leading-relaxed text-muted">Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։</p>
    </PageShell>
  );
}

// Ինչ է անում այս ֆայլը. /church/questions՝ ընտրված ՀՏՀ-ն 6 բաժնով, հետո «Բոլոր հարցերը» մյուս էջերից, որոնում և «Չգտա՞ք․ հարցրեք» ձևը։
