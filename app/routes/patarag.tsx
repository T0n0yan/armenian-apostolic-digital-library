import { Minus, Plus, Sun } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/patarag";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { getPataragBook } from "../data/patarag-book.server";
import {
  type BookPart, type BookRow, type Para, type Side, type TextMode,
  headingText, isPeople, rowsOf, SECRET_NOTE, sectionsOf, SIGNS, visibleIn, WHO_LABEL,
} from "../utils/patarag-book";
import { breadcrumbJsonLd, pageTitle, seoMeta } from "../utils/seo";

const TITLE = "Պատարագամատույց";
const PATH = "/patarag";
const PARTS: Array<[BookPart, string]> = [["patarag", "Սուրբ Պատարագ"], ["hogehangist", "Հոգեհանգիստ"]];
const partOf = (url: string): BookPart => new URL(url).searchParams.get("mas") === "hogehangist" ? "hogehangist" : "patarag";

export function meta({}: Route.MetaArgs) {
  return seoMeta({
    title: pageTitle(TITLE, "Սուրբ Պատարագ"),
    description: "Հայաստանյայց Առաքելական Եկեղեցու Սուրբ Պատարագի և Հոգեհանգստյան կարգի տեքստը՝ գրաբար և աշխարհաբար, կանգնելու, նստելու և ծնկելու նշաններով։",
    path: PATH,
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: TITLE, path: PATH }])],
  });
}

export function loader({ request }: Route.LoaderArgs) {
  const part = partOf(request.url);
  return { part, rows: rowsOf(getPataragBook(), part) };
}

const MODES: Array<[TextMode, string]> = [["grabar", "Գրաբար"], ["ashkharhabar", "Աշխարհաբար"], ["both", "Երկուսը"]];
const SIZES = [16, 18, 20, 23, 26];
const segment = "min-h-10 flex-1 cursor-pointer rounded-button border-0 bg-transparent px-2 text-[13.5px] font-semibold text-muted no-underline grid place-items-center";
const segmentOn = "bg-[rgb(217_181_111/18%)] text-ink shadow-[inset_0_0_0_1px_rgb(217_181_111/45%)]";
const roundButton = "grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-edge bg-subtle text-ink disabled:opacity-40";
const rubricText = "m-0 text-[13.5px] leading-snug text-muted italic";
const noteBox = "m-0 rounded-button bg-subtle px-3 py-2 text-[13px] leading-snug text-muted";

function readPreference<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; }
}
function writePreference(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* մասնավոր պատուհան */ }
}

/** Էկրանը չի մարում (Screen Wake Lock), քանի դեռ միացված է և էջը բաց է։ */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let active = true;
    const request = () => navigator.wakeLock.request("screen").then((sentinel) => { if (active) lock = sentinel; else void sentinel.release(); }).catch(() => null);
    const again = () => { if (document.visibilityState === "visible") void request(); };
    void request();
    document.addEventListener("visibilitychange", again);
    return () => { active = false; document.removeEventListener("visibilitychange", again); void lock?.release(); };
  }, [on]);
}

/** Պարբերությունները. թավը՝ բարձրաձայն, ծածուկի տեղում՝ նշում։ */
function Paragraphs({ paras }: { paras: Para[] }) {
  return paras.map((para, index) => "secret" in para
    ? <div key={index} className={`${rubricText} not-first:mt-1.5`}>{SECRET_NOTE}</div>
    : <p key={index} className={`m-0 ${para.b ? "font-semibold" : ""} ${para.gap ? "mt-3" : ""}`}>{para.t}</p>);
}

/** Երկու լեզվով ռեժիմում ծածուկի նշումը մեկ անգամ է (գրաբարի տակ)։ */
const withoutSecret = (side: Side): Side => ({ ...side, paras: side.paras.filter((para) => !("secret" in para)) });

/** Մեկ լեզվի տեքստը։ `muted`՝ երկու լեզվով ռեժիմում աշխարհաբարը։ */
function SideText({ side, grabar, size, muted }: { side: Side; grabar: boolean; size: number; muted: boolean }) {
  return (
    <div className={`reading-body ${grabar ? "prayer-text" : ""} grid gap-1 leading-[1.6] ${muted ? "text-muted" : "text-ink"}`} lang="hy" style={{ fontSize: size }}>
      <Paragraphs paras={side.paras} />
    </div>
  );
}

/** Խոսողների բուն անունները (մնացած վերնագրերը ցուցումներ են, օր.՝ «Դպրաց դասը երգում է…»)։ */
const SPEAKER_WORDS: Record<string, true> = Object.fromEntries(
  [...Object.values(WHO_LABEL.grabar), ...Object.values(WHO_LABEL.ashkharhabar), "Քահանայ"].map((label) => [label, true]),
);

function Row({ row, mode, size }: { row: BookRow; mode: TextMode; size: number }): ReactNode {
  const both = mode === "both";
  const showG = mode !== "ashkharhabar";
  const showA = mode !== "grabar";
  if (row.k === "sign") {
    return (
      <li className="px-4 pt-3">
        <span className="inline-flex items-center gap-1.5 rounded-chip border border-edge bg-subtle px-2 py-0.5 text-[12.5px] font-semibold text-gold-bright">
          <span aria-hidden="true">{row.sign}</span>{SIGNS[row.sign] ?? row.sign}
        </span>
      </li>
    );
  }
  if (row.k === "secret") return <li className="px-4 py-3"><p className={rubricText}>{SECRET_NOTE}</p></li>;
  if (row.k === "explain") return <li className="px-4 py-3"><p className={noteBox}>{row.a}</p></li>;
  if (row.k === "rubric") {
    return (
      <li className="grid gap-1 px-4 py-3">
        {showG && row.g ? row.g.map((line, index) => <p key={`g${index}`} className={rubricText}>{line}</p>) : null}
        {showA && row.a ? row.a.map((line, index) => <p key={`a${index}`} className={`${rubricText} ${both && row.g ? "opacity-80" : ""}`}>{line}</p>) : null}
      </li>
    );
  }
  if (row.k !== "say") return null;
  const people = isPeople(row.who);
  // Խոսողը՝ ընտրված լեզվով (երկու լեզվով՝ աշխարհաբար). «…ասէ·» տիպի ցուցումը՝ շեղատառ տողով։
  const side = mode === "grabar" ? row.g ?? row.a : row.a ?? row.g;
  const language = side === row.g ? "grabar" : "ashkharhabar";
  const written = side?.label ?? "";
  const known = written in SPEAKER_WORDS;
  const instruction = row.who === "label" || (written && !known) ? written : "";
  const speaker = row.who === "label" || row.who === "cont" ? "" : known ? written : WHO_LABEL[language][row.who] ?? "";
  return (
    <li className={`grid gap-1.5 border-l-[3px] px-4 py-3 ${people ? "border-l-[rgb(217_181_111/70%)] bg-[rgb(217_181_111/8%)]" : "border-l-transparent"}`}>
      {speaker ? <span className={`text-sm font-semibold ${people ? "text-gold-bright" : "text-gold"}`}>{speaker}</span> : null}
      {instruction ? <p className={rubricText}>{instruction}</p> : null}
      {showG && row.g ? <SideText side={row.g} grabar size={SIZES[size]} muted={false} /> : null}
      {showA && row.a ? <SideText side={both && row.g ? withoutSecret(row.a) : row.a} grabar={false} size={SIZES[size] - (both && row.g ? 2 : 0)} muted={both && Boolean(row.g)} /> : null}
    </li>
  );
}

/** Սուրբ Պատարագի և Հոգեհանգստյան կարգի տեքստը՝ եկեղեցում հետևելու համար։ */
export default function Patarag({ loaderData }: Route.ComponentProps) {
  const { part, rows } = loaderData;
  const [mode, setMode] = useState<TextMode>("both");
  const [size, setSize] = useState(1);
  const [awake, setAwake] = useState(false);
  const sections = useMemo(() => sectionsOf(rows, part), [rows, part]);
  const contents = sections.filter((section) => section.heading && section.heading.level < 3);

  useEffect(() => {
    setMode(readPreference<TextMode>("patarag-book-mode", "both"));
    setSize(readPreference("patarag-book-size", 1));
  }, []);
  useWakeLock(awake);

  const choose = (next: TextMode) => { setMode(next); writePreference("patarag-book-mode", next); };
  const resize = (step: number) => { const next = Math.max(0, Math.min(SIZES.length - 1, size + step)); setSize(next); writePreference("patarag-book-size", next); };

  return (
    <PageShell>
      <SiteNav />
      <PageHeader backTo="/" backLabel="Գլխավոր" title={TITLE} />
      <p className="m-0 px-1 text-center text-[14.5px] leading-[1.6] text-muted">
        Ժողովրդի պատասխաններն ընդգծված են ոսկեգույնով։ Քահանայի ծածուկ աղոթքները ցույց չեն տրվում։
      </p>

      <nav className="paper-card mt-4 flex gap-1 rounded-card p-1.5" aria-label="Մաս">
        {PARTS.map(([value, label]) => (
          <Link key={value} to={value === "patarag" ? PATH : `${PATH}?mas=${value}`} replace preventScrollReset
            className={`${segment} ${part === value ? segmentOn : ""}`} aria-current={part === value ? "page" : undefined}>{label}</Link>
        ))}
      </nav>

      <section className="paper-card mt-3 grid gap-2 rounded-card px-4 py-3" aria-label="Նշաններ">
        <p className="m-0 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-muted">
          {Object.entries(SIGNS).slice(0, 3).map(([sign, label]) => <span key={sign}><span className="font-semibold text-gold-bright" aria-hidden="true">{sign}</span> {label}</span>)}
        </p>
        {contents.length > 1 ? (
          <details className="text-[14px]">
            <summary className="cursor-pointer font-semibold text-gold-bright">Բովանդակություն</summary>
            <ol className="m-0 mt-2 grid list-none gap-1 p-0">
              {contents.map((section) => (
                <li key={section.id} className={section.heading!.level === 2 ? "pl-4" : "font-semibold"}>
                  <a className="text-ink no-underline hover:text-gold-bright" href={`#${section.id}`}>{headingText(section.heading!, mode)}</a>
                </li>
              ))}
            </ol>
          </details>
        ) : null}
      </section>

      <div className="paper-sheet sticky top-2 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-card p-1.5">
        <div className="flex min-w-[240px] flex-1 gap-1" role="group" aria-label="Լեզու">
          {MODES.map(([value, label]) => <button key={value} type="button" className={`${segment} ${mode === value ? segmentOn : ""}`} aria-pressed={mode === value} onClick={() => choose(value)}>{label}</button>)}
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" className={roundButton} onClick={() => resize(-1)} disabled={size === 0} aria-label="Փոքրացնել տառը"><Minus aria-hidden="true" size={16} /></button>
          <button type="button" className={roundButton} onClick={() => resize(1)} disabled={size === SIZES.length - 1} aria-label="Մեծացնել տառը"><Plus aria-hidden="true" size={16} /></button>
          <button type="button" className={`${roundButton} ${awake ? "!border-[rgb(217_181_111/60%)] text-gold-bright" : ""}`} onClick={() => setAwake((value) => !value)} aria-pressed={awake} aria-label="Էկրանը չմարի" title="Էկրանը չմարի"><Sun aria-hidden="true" size={16} /></button>
        </div>
      </div>

      {sections.map((section) => {
        const visible = section.rows.filter((row) => visibleIn(row, mode));
        const heading = section.heading;
        const subtitle = heading && mode === "both" && heading.g && heading.a && heading.g !== heading.a ? heading.a : "";
        return (
          <section key={section.id} id={section.id} className="mt-6 grid scroll-mt-24 gap-2">
            {heading ? (
              <header className="grid gap-0.5 px-1">
                {heading.level === 1
                  ? <h2 className="m-0 font-noto text-[22px] leading-tight font-semibold text-gold-bright">{headingText(heading, mode)}</h2>
                  : <h3 className={`m-0 font-noto font-semibold text-gold ${heading.level === 2 ? "text-[17px]" : "text-[15px]"}`}>{headingText(heading, mode)}</h3>}
                {subtitle ? <p className="m-0 text-[13px] text-muted">{subtitle}</p> : null}
              </header>
            ) : null}
            {visible.length ? (
              <ol className="paper-card m-0 list-none overflow-hidden rounded-card p-0 pb-1">
                {visible.map((row, index) => <Row key={index} row={row} mode={mode} size={size} />)}
              </ol>
            ) : null}
          </section>
        );
      })}

      <p className="mx-auto mt-7 mb-0 max-w-[560px] text-center text-[12.5px] leading-relaxed text-muted">
        ⚑ Ճշտել. տեքստը ստուգվում է հոգևորականի կողմից։
      </p>
    </PageShell>
  );
}
