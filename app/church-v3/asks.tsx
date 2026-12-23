// «Հաճախ տրվող հարցեր». առանց նկարի էջ՝ որոնում, հարցերը 6 բաժնով, մյուս էջերի հարցերը, «Չգտա՞ք․ հարցրեք»։
import { ChevronDown, MessageCircleQuestion, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useFetcher } from "react-router";
import { parseTelegramSearchQuery } from "../../shared/telegram-search";
import { AnswerExtras } from "../components/answer-extras";
import { LinkedQuestions } from "../components/church/linked-questions";
import { useChurchFind } from "../components/church/search-hooks";
import { TextWithLists } from "../components/text-with-lists";
import { fieldControl, primaryButton } from "../components/ui-styles";
import { ASK_URL, SUBMISSION_LIMITS } from "../utils/questions";
import { useFindFlash } from "../utils/find-flash";
import { onSummaryClick } from "../utils/smooth-details";
import { useAnchor, useTopic } from "./topic";
import { Columns, type Section } from "./columns";
import { EditLink } from "./topics";
import type { AsksTopic } from "./types";
import "./when.css";

/** «Չգտա՞ք․ հարցրեք»՝ ձևը կայքում (հարցը գնում է ադմինին) կամ Telegram բոտը։ */
function AskBox() {
  /** Ամեն ուղարկվածից հետո՝ նոր ձև. մարդը կարող է մի քանի հարց գրել իրար հետևից։ */
  const [turn, setTurn] = useState(0);
  const fetcher = useFetcher<{ ok: boolean; error?: string }>({ key: `ask-${turn}` });
  const sent = fetcher.data?.ok === true;
  return <section className="paper-panel mt-10 grid gap-2.5 rounded-card px-4 py-4" id="ask">
    <h2 className="flex items-center gap-2 font-noto text-lg font-semibold text-gold-bright"><MessageCircleQuestion aria-hidden="true" size={19} />Չգտա՞ք․ հարցրեք</h2>
    {sent ? <div className="grid justify-items-start gap-2.5" role="status">
      <p className="m-0 text-sm leading-relaxed text-ink">Շնորհակալություն, հարցը ստացանք։ Պատասխանը կավելացնենք այս էջում։</p>
      <button className="pill-link cursor-pointer" type="button" onClick={() => setTurn(turn + 1)}>Գրել ևս մեկ հարց</button>
    </div> : <fetcher.Form method="post" action="/church/questions" className="grid gap-2.5">
      <p className="m-0 text-sm leading-relaxed text-ink">Գրեք ձեր հարցը։ Եթե մի քանիսն են, ուղարկեք հերթով։ Պատասխանը կավելացնենք այստեղ, որ օգնի նաև ուրիշներին։ Անունը պետք չէ։</p>
      <textarea className={`${fieldControl} min-h-24 resize-y`} name="question" required minLength={5} maxLength={SUBMISSION_LIMITS.question} placeholder="Ձեր հարցը" aria-label="Ձեր հարցը" />
      <input className={fieldControl} name="contact" maxLength={SUBMISSION_LIMITS.contact} placeholder="Ինչպես պատասխանել ձեզ (կամավոր՝ Telegram կամ էլ. փոստ)" aria-label="Կապ (կամավոր)" />
      <input className="hidden" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {fetcher.data && !fetcher.data.ok ? <p className="m-0 text-sm text-danger" role="alert">{fetcher.data.error}</p> : null}
      <button className={`${primaryButton} w-fit`} type="submit" disabled={fetcher.state !== "idle"}>{fetcher.state !== "idle" ? "Ուղարկվում է…" : "Ուղարկել հարցը"}</button>
    </fetcher.Form>}
    <a className="w-fit text-sm font-semibold text-gold-bright" href={ASK_URL} target="_blank" rel="noreferrer">Կամ գրեք Telegram-ով →</a>
  </section>;
}

function Questions({ topic, openSearch }: { topic: AsksTopic; openSearch: (query: string) => void }) {
  const { questions, videos, groups, linked } = topic;
  const [query, setQuery] = useState("");
  const typed = Boolean(parseTelegramSearchQuery(query).normalized);
  const { result } = useChurchFind(query, typed);
  const shown = useMemo(() => {
    if (!typed) return questions;
    const found = new Set((result?.hits ?? []).flatMap((hit) => hit.doc.href.startsWith("/church/questions#q-") ? [hit.doc.href.slice("/church/questions#".length)] : []));
    return questions.filter((item) => found.has(`q-${item.id}`));
  }, [typed, result, questions]);
  const parts = groups.map(({ key, title, topics }) => ({ key, title, items: topics.flatMap((name) => shown.filter((item) => item.topic === name)) })).filter((group) => group.items.length);
  useAnchor(true);
  useFindFlash("/church/questions", ".v3-asks");
  return <>
    <label className="search-field mt-6 flex min-h-13 items-center gap-2.5 pr-2 pl-4">
      <Search aria-hidden="true" size={18} className="shrink-0 text-muted" />
      <span className="sr-only">Փնտրել հարցերում</span>
      <input className="min-w-0 flex-1 border-0 bg-transparent text-base text-ink outline-none placeholder:text-faint" type="search" enterKeyHint="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Օրինակ՝ կնքահայր, հաղորդություն" />
      {query ? <button type="button" className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-faint hover:text-ink" onClick={() => setQuery("")} aria-label="Մաքրել"><X aria-hidden="true" size={17} /></button> : null}
    </label>
    {typed && !shown.length ? <div className="mt-5 grid gap-2">
      <p className="m-0 text-base text-ink">Այս հարցերում «{query.trim()}» չգտանք։</p>
      <button type="button" className="search-field min-h-11 w-fit cursor-pointer rounded-full px-4 text-base font-semibold text-gold-bright" onClick={() => openSearch(query.trim())}>Փնտրել ամբողջ բաժնում</button>
    </div> : null}
    <Columns sections={typed && !shown.length ? [] : parts.map(({ key, title, items }): Section => ({ id: `topic-${key}`, title, name: title, rows: true, body: <div className="v3-faq">{items.map((item) => <details key={item.id} id={`q-${item.id}`} data-find-group className="group">
      <summary onClick={onSummaryClick}><span>{item.question}</span><ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} /></summary>
      <div>
        <TextWithLists className="reading-body text-ink" text={item.answer} />
        <AnswerExtras links={item.links} video={videos[String(item.id)]} />
        {item.status !== "published" ? <span className="w-fit rounded-chip bg-[rgb(178_72_63/12%)] px-2 py-0.5 text-sm font-bold text-danger">⚑ Ճշտել · Ստուգման մեջ</span> : null}
      </div>
    </details>)}</div> }))}
      after={<>
        <LinkedQuestions groups={linked} query={query} />
        <AskBox />
        <EditLink to="/admin/questions" />
        <p className="m-0 text-sm leading-relaxed text-muted">Ձեր կոնկրետ դեպքի համար դիմեք ձեր ծխի քահանային։</p>
      </>} />
  </>;
}

export function AsksContent({ openSearch }: { openSearch: (query: string) => void }) {
  const topic = useTopic("/church/questions");
  return <div className="v3-when-page v3-asks">
    <h1>Հաճախ տրվող հարցեր</h1>
    {topic && topic !== "error" && topic.kind === "asks" ? <Questions topic={topic} openSearch={openSearch} />
      : topic === undefined ? <div className="v3-asks-wait" aria-busy="true" /> : <p>Հարցերը չբացվեցին։ Ստուգեք կապը և փորձեք նորից։</p>}
  </div>;
}

// Ինչ է անում այս ֆայլը. /church/questions էջը նոր դիզայնով։ Ձևի պատասխանը՝ routes/church-v3.tsx-ի action-ը։
