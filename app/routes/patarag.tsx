import { env } from "cloudflare:workers";
import { BookOpen, CalendarDays, ChevronDown, History, Info, ListOrdered, Minus, Music, Pencil, Plus, Search, Settings, Trash2 } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useRevalidator } from "react-router";
import type { Route } from "./+types/patarag";
import { BottomSheet } from "../components/bottom-sheet";
import { PataragNotes } from "../components/patarag-notes";
import { PataragSearch, type SearchPick } from "../components/patarag-search";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { getOptionalTelegramAdmin } from "../auth/admin.server";
import { type Ask, ConfirmSheet, HistorySheet, insertRow, KindPicker, RowEditor, RowTools, type MusicChange } from "../components/patarag-editor";
import { editorEnabled, loadPataragBook } from "../data/patarag-book.server";
import {
  type BookFont, type BookRow, type BookView, type Music as MusicScan, type Para, type SavedPlace, type Side, type TextMode,
  BOOKLET_SPEAKERS, bookletRow, hasText, headingText, imageSrc, incipitParas, isFreshPlace, isPeople, mainSectionsOf, momentGroups, sameVoice, SECRET_NOTE, sectionsOf, SIGNS, visibleIn, WHO_LABEL,
} from "../utils/patarag-book";
import { rowSummary } from "../utils/patarag-edit";
import { liturgyDay, yerevanToday } from "../utils/patarag-day";
import { breadcrumbJsonLd, pageTitle, seoMeta } from "../utils/seo";

const TITLE = "Պատարագամատույց";
const PATH = "/liturgy";

export function meta({}: Route.MetaArgs) {
  return seoMeta({
    title: pageTitle(TITLE, "Սուրբ Պատարագ"),
    description: "Հայաստանյայց Առաքելական Եկեղեցու Սուրբ Պատարագի տեքստը՝ գրաբար և աշխարհաբար, կանգնելու, նստելու և ծնկելու նշաններով։",
    path: PATH,
    jsonLd: [breadcrumbJsonLd([{ name: "Գլխավոր", path: "/" }, { name: TITLE, path: PATH }])],
  });
}

export async function loader({ request }: Route.LoaderArgs) {
  const { book, version } = await loadPataragBook(env.DB);
  // Խմբագրիչը՝ միայն staging-ում (PATARAG_EDITOR) և միայն գլխավոր ադմինի համար
  const editor = editorEnabled() && (await getOptionalTelegramAdmin(request, env.DB).catch(() => null))?.owner ? version : null;
  const { rows, landmarks, music } = book;
  return { rows, landmarks, music, meta: { version: book.version, pages: book.pages, patches: book.patches }, editor, today: liturgyDay(yerevanToday()) };
}

// Կարգավորումներ (localStorage)
const SIZES = [13, 14, 15, 16, 18, 20, 23, 26];
const DEFAULT_SIZE = 3; // 16px
const KEY = { mode: "patarag-book-mode", font: "patarag-book-font", size: "patarag-book-size2", compact: "patarag-book-compact", awake: "patarag-book-awake", place: "patarag-book-place" };

/** Նկարների թուղթը. բաց թեմայում՝ սպիտակ, մուգում՝ հին գրքի կրեմագույն էջ (սպիտակը չի կուրացնում, գծերը մնում են)։ */
const PAPER_CSS = `.patarag-paper{background:#fff}
:root[data-theme="dark"] .patarag-paper{background:#d9ccb2}
:root[data-theme="dark"] .patarag-paper img{mix-blend-mode:multiply;filter:brightness(.97)}
[data-edit]{padding-right:5.25rem!important}
[data-moved]{outline:2px solid rgb(217 181 111/80%);outline-offset:-2px;transition:outline-color .4s}
[data-check]{--check:#b3261e;box-shadow:inset 3px 0 0 var(--check);background:rgb(179 38 30/7%)!important}
:root[data-theme="dark"] [data-check]{--check:#f08a80}
[data-check]::before{content:"⚑ Ստուգել";display:block;color:var(--check);font-size:12px;font-weight:600;font-style:normal;margin-bottom:2px}
@media (prefers-color-scheme:dark){:root:not([data-theme]) .patarag-paper{background:#d9ccb2}
:root:not([data-theme]) .patarag-paper img{mix-blend-mode:multiply;filter:brightness(.97)}}`;
const segment = "min-h-11 flex-1 cursor-pointer rounded-button border-0 bg-transparent px-2 text-[13.5px] font-semibold text-muted no-underline grid place-items-center";
const segmentOn = "bg-[rgb(217_181_111/18%)] text-ink shadow-[inset_0_0_0_1px_rgb(217_181_111/45%)]";
/** Էջի կլոր կոճակները մենյուի վերևում. եզրագիծ և ստվեր, որ երկու թեմայում էլ երևան տեքստի վրա։ */
const fab = "paper-fab grid size-12 cursor-pointer place-items-center rounded-full border border-[rgb(217_181_111/55%)] text-gold-bright transition-transform active:scale-95";
/** Գրքույկի շապիկի լուսանկարը (տերը կուղարկի). null՝ դեռ չկա։ */
const SOURCE_COVER: { src: string; w: number; h: number } | null = null;
const roundButton = "grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border border-edge bg-subtle text-ink disabled:opacity-40";
const rubricText = "text-[13.5px] leading-snug text-muted italic";
const sheetTitle = "m-0 text-[13px] font-semibold text-gold";

function readPreference<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) as T : fallback; } catch { return fallback; }
}
function writePreference(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* մասնավոր պատուհան */ }
}

/**
 * Էկրանը չի մարում (Screen Wake Lock), քանի դեռ միացված է և էջը բաց է։
 * held՝ lock-ը հիմա իսկապես կա՞ (մերժվել է, բրաուզերը չի աջակցում, էջը հետին պլանում է → false)։
 * Նորից փորձում է՝ էջին վերադառնալիս, lock-ը կորցնելիս, առաջին սեղմումով/scroll-ով (Safari)։
 */
function useWakeLock(on: boolean) {
  const [held, setHeld] = useState(false);
  const retry = useRef<() => void>(() => {});
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let active = true;
    let pending = false;
    let lastTry = 0;
    const request = (force = false) => {
      if (!active || pending || lock || document.visibilityState !== "visible") return;
      if (!force && Date.now() - lastTry < 3000) return; // մերժումից հետո ամեն scroll-ին չփորձել
      pending = true;
      lastTry = Date.now();
      navigator.wakeLock.request("screen").then((sentinel) => {
        if (!active) return void sentinel.release();
        lock = sentinel;
        setHeld(true);
        sentinel.addEventListener("release", () => { if (lock === sentinel) { lock = null; setHeld(false); } });
      }).catch(() => setHeld(false)).finally(() => { pending = false; });
    };
    const onVisible = () => request(true);
    // Անջատիչին սեղմելը ինքն է որոշում (թե չէ նույն սեղմումը միացնում ու անմիջապես անջատում է)
    const onTouch = (event: PointerEvent) => { if (!(event.target instanceof Element && event.target.closest("[data-wake-switch]"))) request(true); };
    const onScroll = () => request();
    retry.current = () => request(true);
    request(true);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pointerdown", onTouch, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      active = false;
      retry.current = () => {};
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pointerdown", onTouch);
      window.removeEventListener("scroll", onScroll);
      const current = lock;
      lock = null;
      setHeld(false);
      void current?.release();
    };
  }, [on]);
  return { held, retry: () => retry.current() };
}

/** Լայն էկրա՞ն (կողք կողքի ռեժիմը միայն այնտեղ է)։ */
function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

type Look = { font: BookFont; size: number; compact: boolean };

/**
 * Պարբերությունները՝ div-երով (ոչ p). կայքի ընդհանուր «տառատեսակ» կարգավորումը .reading-body p-ին !important է դնում,
 * իսկ div-ի սեփական font-family-ն միշտ գերակա է ժառանգվածից, ուստի էջի «Գրքային/Պարզ» ընտրությունը աշխատում է։
 */
/** bold՝ բարձրաձայն ասվող տեքստը թավ է (ինչպես կապույտ գրքում, տիրոջ որոշում 2026-12-11)։ */
function Paragraphs({ paras, look, muted, bold }: { paras: Para[]; look: Look; muted?: boolean; bold?: boolean }) {
  const family = look.font === "book" ? "font-book [font-synthesis:weight_style]" : "font-sans";
  return (
    <div className={`reading-body grid ${muted ? "text-muted" : "text-ink"}`} lang="hy"
      style={{ fontSize: muted ? Math.max(13, look.size - 2) : look.size, lineHeight: look.compact ? 1.45 : look.font === "book" ? 1.75 : 1.6 }}>
      {paras.map((para, index) => "secret" in para
        ? <div key={index} className="py-0.5 text-[12.5px] text-faint italic">{SECRET_NOTE}</div>
        : <div key={index} className={`${family} ${para.b || bold ? "font-semibold" : ""} ${para.gap ? "mt-3" : ""}`}>{para.t}</div>)}
    </div>
  );
}

const SPEAKER_WORDS: Record<string, true> = Object.fromEntries(
  [...Object.values(WHO_LABEL.grabar), ...Object.values(WHO_LABEL.ashkharhabar), "Քահանայ", ...BOOKLET_SPEAKERS].map((label) => [label, true]),
);

type RowProps = {
  row: BookRow; index: number; mode: TextMode; view: BookView; look: Look; open: boolean; notesOpen: boolean; continued: boolean;
  /** Գրքույկի տեսքում՝ սկզբի փոխարեն ամբողջ տեքստը բացված է */
  whole: boolean; onWhole: (index: number) => void;
  music: Record<string, MusicScan>; onToggle: (index: number) => void; onNotes: (index: number) => void; onShow: (picture: Picture) => void;
  onQuickEdit?: (index: number) => void;
  onQuickDelete?: (index: number) => void;
};
const quickEdit = "absolute top-1.5 right-1.5 z-[1] grid size-8 cursor-pointer place-items-center rounded-full border border-edge bg-subtle text-muted";
type Picture = { src: string; caption: string; wide?: boolean };

function Row({ row: original, index, mode, view, look, open, notesOpen, continued, whole, onWhole, music, onToggle, onNotes, onShow, onQuickEdit, onQuickDelete }: RowProps): ReactNode {
  const id = `r-${index}`;
  // «Գրքույկ» տեսքում գրաբարը՝ գրքույկից
  const { row, cut: bookCut } = bookletRow(original, view, whole);
  // Խմբագրիչ. կարմիր «⚑ Ստուգել» և տողի վրա մատիտ (կարդալու ռեժիմում)
  const marks = { ...(row.check ? { "data-check": "" } : {}), ...(onQuickEdit ? { "data-edit": "" } : {}) };
  const edit = onQuickEdit ? (
    <button type="button" className={`${quickEdit} ${continued ? "!top-0" : ""}`} aria-label="Խմբագրել այս տողը" title="Խմբագրել" onClick={(event) => { event.stopPropagation(); onQuickEdit(index); }}><Pencil aria-hidden="true" size={13} /></button>
  ) : null;
  const drop = onQuickDelete ? (
    <button type="button" className={`${quickEdit} ${continued ? "!top-0" : ""} !right-11 text-[#b3261e]`} aria-label="Ջնջել այս տողը" title="Ջնջել" onClick={(event) => { event.stopPropagation(); onQuickDelete(index); }}><Trash2 aria-hidden="true" size={13} /></button>
  ) : null;
  if (row.k === "sign") {
    return (
      <li id={id} data-row={index} {...marks} className="relative scroll-mt-24 px-4 pt-3">
        <span className="inline-flex items-center gap-1.5 rounded-chip border border-edge bg-subtle px-2 py-0.5 text-[12.5px] font-semibold text-gold-bright">
          <span aria-hidden="true">{row.sign}</span>{SIGNS[row.sign] ?? row.sign}
        </span>
        {edit}{drop}
      </li>
    );
  }
  // Մանր վերնագիրը կարդալու տեսքում չի երևում. միայն «Որտե՞ղ ենք»-ի և որոնման նշան է
  if (row.k === "h") return <li id={id} data-row={index} aria-hidden="true" className="h-0 scroll-mt-24 list-none overflow-hidden" />;
  if (row.k === "secret") return <li id={id} data-row={index} {...marks} className="relative scroll-mt-24 px-4 py-1.5 text-[12.5px] text-faint italic">{SECRET_NOTE}{edit}{drop}</li>;
  if (row.k === "explain") {
    return (
      <li id={id} data-row={index} {...marks} className="relative scroll-mt-24 px-4 py-1.5">
        <details className="group">
          <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 text-[13px] font-semibold text-muted [&::-webkit-details-marker]:hidden">
            <Info aria-hidden="true" size={15} />Ի՞նչ է կատարվում
          </summary>
          <p className="m-0 mt-1 whitespace-pre-line rounded-button bg-subtle px-3 py-2 text-[13.5px] leading-snug text-muted">{row.a}</p>
        </details>
        {edit}{drop}
      </li>
    );
  }
  if (row.k === "vary") {
    return (
      <li id={id} data-row={index} {...marks} className="relative scroll-mt-24 px-4 pt-4 pb-1">
        <div className="rounded-button border border-[rgb(217_181_111/55%)] bg-[rgb(217_181_111/10%)] px-3 py-2.5">
          <p className="m-0 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-gold-bright"><CalendarDays aria-hidden="true" size={14} />Փոխվում է ըստ օրվա</p>
          <p className="m-0 mt-0.5 text-[15px] font-semibold text-ink">{row.title}</p>
          {row.a ? <p className="m-0 mt-1 whitespace-pre-line text-[13.5px] leading-snug text-muted">{row.a}</p> : null}
        </div>
        {edit}{drop}
      </li>
    );
  }
  if (row.k === "image") {
    return (
      <li id={id} data-row={index} {...marks} className="relative scroll-mt-24 px-4 py-3">
        <button type="button" className="mx-auto block w-full max-w-[260px] cursor-zoom-in rounded-button border-0 patarag-paper p-2" onClick={() => onShow({ src: imageSrc(row), caption: row.caption })} aria-label={`Մեծացնել նկարը. ${row.caption}`}>
          <img className="block h-auto w-full" src={imageSrc(row)} width={row.w} height={row.h} alt={row.caption} loading="lazy" decoding="async" />
        </button>
        {edit}{drop}
      </li>
    );
  }
  if (row.k !== "rubric" && row.k !== "say") return null;

  const side = mode === "side";
  // Հիմնական լեզուն և թարգմանությունը (սեղմելով բացվում է հենց տողի տակ)
  const main = mode === "ashkharhabar" ? "a" : "g";
  const other = main === "g" ? "a" : "g";
  // Սեղմելը բացում է միայն եթե մյուս լեզվում բարձրաձայն տեքստ կա (ոչ միայն ծածուկ)
  const toggle = !side && Boolean(row[main]) && (row.k === "rubric" ? Boolean(row[other]?.length) : hasText(row[other]));
  // Մկնիկ/մատ՝ ամբողջ տողի վրա, ստեղնաշար/screen reader՝ տեքստի մասի վրա (կոճակը կոճակի մեջ չլինի)
  const click = toggle ? { onClick: (event: MouseEvent) => { if (!window.getSelection()?.toString().trim() && !(event.target as Element).closest("button, a")) onToggle(index); } } : {};
  const keys = toggle ? {
    role: "button", tabIndex: 0, "aria-expanded": open, "aria-controls": `t-${index}`,
    onKeyDown: (event: KeyboardEvent) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onToggle(index); } },
  } : {};

  if (row.k === "rubric") {
    const lines = (key: "g" | "a", muted = false) => row[key]?.map((line, at) => <p key={`${key}${at}`} className={`m-0 ${rubricText} ${muted ? "opacity-80" : ""}`}>{line}</p>);
    return (
      <li id={id} data-row={index} {...marks} className={`relative scroll-mt-24 grid gap-1 px-4 py-3 ${toggle ? "cursor-pointer" : ""} ${side ? "lg:grid-cols-2 lg:gap-6" : ""}`} {...click}>
        {side ? <><div>{lines("g")}</div><div>{lines("a")}</div></> : <div className="grid gap-1 rounded-button outline-offset-4" {...keys}>
          {lines(row[main] ? main : other)}
          {open ? <div id={`t-${index}`} className="mt-1 border-t border-edge pt-2">{lines(other, true)}</div> : null}
        </div>}
        {edit}{drop}
      </li>
    );
  }

  const people = isPeople(row.who);
  const shown = (side ? row.g ?? row.a : row[main] ?? row[other]) as Side;
  const language = shown === row.g ? "grabar" : "ashkharhabar";
  const written = shown.label ?? "";
  const known = written in SPEAKER_WORDS;
  const instruction = row.who === "label" || (written && !known) ? written : "";
  // Նույն խոսողը շարունակում է՝ անունը կրկին չի գրվում
  const speaker = continued || row.who === "label" || row.who === "cont" ? "" : known ? written : WHO_LABEL[language][row.who] ?? "";
  const scan = row.music ? music[row.music] : undefined;
  // Գրքույկ. պատարագչի աղոթքից՝ միայն սկիզբը «…»-ով, կոճակով բացվում է ամբողջը
  const short = (value?: Side) => value && row.inc && view === "short" && !whole ? incipitParas(value, row.inc) : null;
  const cut = bookCut || Boolean(short(shown)?.cut);
  // Ծածուկ աղոթքները կայքում չեն (տիրոջ որոշում)
  const textOf = (value: Side) => (short(value)?.paras ?? value.paras).filter((para) => !("secret" in para));
  const more = cut || (whole && original.inc && view === "short") ? (
    <button type="button" className="inline-flex min-h-8 cursor-pointer items-center gap-1 justify-self-start rounded-full border border-edge bg-subtle px-2.5 text-[12.5px] font-semibold text-muted"
      aria-expanded={whole} onClick={() => onWhole(index)}>
      <ChevronDown aria-hidden="true" size={13} className={whole ? "rotate-180" : ""} />{whole ? "Կարճ" : "Ամբողջ աղոթքը"}
    </button>
  ) : null;
  return (
    <li id={id} data-row={index} {...marks} className={`relative scroll-mt-24 grid grid-cols-[minmax(0,1fr)] gap-1.5 border-l-[3px] px-4 ${continued ? "pt-1 pb-3" : "py-3"} ${toggle ? "cursor-pointer" : ""} ${people ? "border-l-[rgb(217_181_111/70%)] bg-[rgb(217_181_111/8%)]" : "border-l-transparent"}`} {...click}>
      {speaker || scan ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {speaker ? <span className={`text-sm font-semibold ${people ? "text-gold-bright" : "text-gold"}`}>{speaker}</span> : null}
          {scan ? (
            <button type="button" className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-full border border-edge bg-subtle px-2.5 text-[12.5px] font-semibold text-gold-bright disabled:cursor-default"
              disabled={!scan.abc}
              onClick={() => onNotes(index)}
              {...(scan.abc ? { "aria-expanded": notesOpen, "aria-controls": `n-${index}` } : {})}
              aria-label={scan.abc ? `Երգվում է. ${notesOpen ? "փակել" : "ցույց տալ"} նոտաները (${scan.title})` : "Երգվում է"}>
              <Music aria-hidden="true" size={13} />Երգվում է
            </button>
          ) : null}
        </div>
      ) : null}
      {instruction ? <p className={`m-0 ${rubricText}`}>{instruction}</p> : null}
      {side ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <div>{row.g ? <Paragraphs paras={textOf(row.g)} look={look} bold /> : null}</div>
          <div>{row.a ? <Paragraphs paras={textOf(row.a)} look={look} muted bold /> : null}</div>
        </div>
      ) : <div className="grid gap-1.5 rounded-button outline-offset-4" {...keys}>
        <Paragraphs paras={textOf(shown)} look={look} bold />
        {open && row[other] ? <div id={`t-${index}`} className="mt-1 border-t border-edge pt-2"><Paragraphs paras={textOf(row[other]!).filter((para) => !("secret" in para))} look={look} muted bold /></div> : null}
      </div>}
      {more}
      {scan?.abc && notesOpen ? (
        <div id={`n-${index}`} className="mt-1 grid min-w-0 gap-1 border-t border-edge pt-2">
          <PataragNotes abc={scan.abc} title={scan.title} />
        </div>
      ) : null}
      {edit}{drop}
    </li>
  );
}

/** Սուրբ Պատարագի տեքստը՝ եկեղեցում հետևելու համար։ */
export default function Patarag({ loaderData }: Route.ComponentProps) {
  // Գիրքը՝ վիճակում, որ խմբագրիչը փոխի առանց էջը վերբեռնելու
  const [book, setBook] = useState({ rows: loaderData.rows, music: loaderData.music, landmarks: loaderData.landmarks });
  const [version, setVersion] = useState(loaderData.editor ?? 0);
  const today = loaderData.today;
  useEffect(() => {
    setBook({ rows: loaderData.rows, music: loaderData.music, landmarks: loaderData.landmarks });
    setVersion(loaderData.editor ?? 0);
  }, [loaderData]);
  const { rows, landmarks, music } = book;
  const canEdit = loaderData.editor !== null;
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState("");
  const [ask, setAsk] = useState<Ask | null>(null);
  const follow = useRef<{ row: number; top: number } | null>(null);
  const versionRef = useRef(version);
  versionRef.current = version;
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  /** Սխալը՝ էկրանին (alert-ը կարող է արգելափակված լինել)։ */
  const fail = (message: string) => {
    setSaving(`⚠ ${message}`);
    window.setTimeout(() => setSaving((value) => value.startsWith("⚠") ? "" : value), 6000);
  };
  const [target, setTarget] = useState<{ at: number; row: BookRow; fresh: boolean } | null>(null);
  const [insertAfter, setInsertAfter] = useState<number | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  /** Պահում է գրքի նոր վիճակը որպես նոր տարբերակ (չհաջողվելիս՝ հետ է բերում)։ */
  const commit = (nextRows: BookRow[], nextMusic: Record<string, MusicScan>, note: string) => {
    const previous = book;
    setBook({ ...book, rows: nextRows, music: nextMusic });
    setSaving("պահվում է…");
    // Պահպանումները՝ հերթով. արագ սեղմելիս յուրաքանչյուրը գնում է նախորդի նոր տարբերակի վրա (այլապես՝ «հնացած» սխալ)
    const run = queue.current.then(async () => {
      try {
        const response = await fetch("/patarag-edit", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ intent: "save", base: versionRef.current, note, book: { ...loaderData.meta, rows: nextRows, music: nextMusic } }),
        });
        const result = await response.json() as { version?: number; landmarks?: typeof landmarks; error?: string };
        if (!response.ok || !result.version) throw new Error(result.error ?? "Չպահպանվեց");
        versionRef.current = result.version;
        setVersion(result.version);
        setBook((value) => ({ ...value, landmarks: result.landmarks ?? value.landmarks }));
        setSaving(`✓ Պահված է (տարբերակ ${result.version})`);
        window.setTimeout(() => setSaving((value) => value.startsWith("✓") ? "" : value), 2000);
      } catch (error) {
        setBook(previous);
        fail(error instanceof Error ? error.message : "Չպահպանվեց");
      }
    });
    queue.current = run;
    return run;
  };

  const short = rowSummary;
  // Խմբագրման ռեժիմը միացնելիս/անջատելիս էկրանին նույն տողը մնում է նույն տեղում (կոճակները տողերը չեն տեղաշարժում)
  const anchor = useRef<{ row: number; top: number } | null>(null);
  const switchEditing = (on: boolean) => {
    const element = document.getElementById(`r-${current}`);
    anchor.current = element ? { row: current, top: element.getBoundingClientRect().top } : null;
    setEditing(on);
  };
  useLayoutEffect(() => {
    const kept = anchor.current;
    anchor.current = null;
    const element = kept && document.getElementById(`r-${kept.row}`);
    if (kept && element) window.scrollBy(0, element.getBoundingClientRect().top - kept.top);
  }, [editing]);
  const quickEdit = canEdit && !editing ? (index: number) => setTarget({ at: index, row: rows[index], fresh: false }) : undefined;
  const saveRow = (row: BookRow, change: MusicChange) => {
    if (!target) return;
    const nextRows = [...rows];
    if (target.fresh) nextRows.splice(target.at, 0, row); else nextRows[target.at] = row;
    const nextMusic = change ? { ...music, [change.id]: change.entry } : music;
    setTarget(null);
    void commit(nextRows, nextMusic, `${target.fresh ? "Ավելացվեց" : "Փոխվեց"}. ${short(row)}`);
  };
  const moveRow = (index: number, step: -1 | 1) => {
    // Էջը հետևում է տեղափոխված տողին, որ նույն սլաքը նորից սեղմելիս նույն տողը շարժվի
    const element = document.getElementById(`r-${index}`);
    follow.current = element ? { row: index + step, top: element.getBoundingClientRect().top } : null;
    const nextRows = [...rows];
    const [row] = nextRows.splice(index, 1);
    nextRows.splice(index + step, 0, row);
    void commit(nextRows, music, `Տեղափոխվեց. ${short(row)}`);
  };
  const deleteRow = (index: number) => {
    setAsk({ text: `Ջնջե՞լ այս տողը. «${short(rows[index])}»`, label: "Ջնջել", busy: "Ջնջվում է…",
      run: () => commit(rows.filter((_, at) => at !== index), music, `Ջնջվեց. ${short(rows[index])}`) });
  };
  const revalidator = useRevalidator();
  const scrollTo = useRef<number | null>(null);
  useLayoutEffect(() => {
    const kept = follow.current;
    follow.current = null;
    const element = kept && document.getElementById(`r-${kept.row}`);
    if (!kept || !element) return;
    window.scrollBy(0, element.getBoundingClientRect().top - kept.top);
    // Կարճ ընդգծում՝ որ երևա, թե որ տողը տեղափոխվեց
    document.querySelectorAll("[data-moved]").forEach((node) => node.removeAttribute("data-moved"));
    element.setAttribute("data-moved", "");
    window.setTimeout(() => element.removeAttribute("data-moved"), 1600);
  }, [rows]);
  useEffect(() => {
    const at = scrollTo.current;
    if (at === null) return;
    scrollTo.current = null;
    requestAnimationFrame(() => document.getElementById(`r-${at}`)?.scrollIntoView({ block: "center" }));
  }, [rows]);
  const undo = (id: number, note: string) => setAsk({ text: `Չեղարկե՞լ այս փոփոխությունը. «${note || id}»`, label: "Չեղարկել", busy: "Չեղարկվում է…", run: () => undoNow(id) });
  const undoNow = async (id: number) => {
    const response = await fetch("/patarag-edit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ intent: "undo", id, base: versionRef.current }) });
    const result = await response.json() as { error?: string; at?: number | null };
    if (!response.ok) { fail(result.error ?? "Չստացվեց"); return; }
    setHistoryOpen(false);
    // Էջը բերում ենք վերադարձված տողի մոտ, ոչ թե սկիզբ
    scrollTo.current = typeof result.at === "number" ? result.at : null;
    await revalidator.revalidate();
  };
  const restore = (id: number) => setAsk({ text: id ? `Վերադարձնե՞լ տարբերակ ${id}-ը` : "Վերադարձնե՞լ գրքի սկզբնական տարբերակը (բոլոր փոփոխությունները կչեղարկվեն, պատմության մեջ կմնան)", label: "Վերադարձնել", busy: "Վերադարձվում է…", run: () => restoreNow(id) });
  const restoreNow = async (id: number) => {
    const response = await fetch("/patarag-edit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ intent: "restore", id, base: versionRef.current }) });
    const result = await response.json() as { error?: string };
    if (!response.ok) { fail(result.error ?? "Չստացվեց"); return; }
    window.location.reload();
  };
  const tools = (index: number) => editing ? (
    <li key={`t-${index}`} className="list-none">
      <RowTools index={index} count={rows.length} onEdit={() => setTarget({ at: index, row: rows[index], fresh: false })}
        onMove={(step) => moveRow(index, step)} onAdd={() => setInsertAfter(index)} onDelete={() => deleteRow(index)} />
    </li>
  ) : null;
  const wide = useWide();
  const [savedMode, setSavedMode] = useState<TextMode>("grabar");
  const [look, setLook] = useState<Look>({ font: "book", size: SIZES[DEFAULT_SIZE], compact: false });
  const [sizeIndex, setSizeIndex] = useState(DEFAULT_SIZE);
  const [awake, setAwake] = useState(true);
  const [ready, setReady] = useState(false);
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  // Տիրոջ որոշում (2026-12-10). կայքում միայն սպիտակ գրքույկն է, կապույտ գիրքը՝ միայն լրացման համար
  const view: BookView = "short";
  const [wholeOpen, setWholeOpen] = useState<Set<number>>(() => new Set());
  const [notesOpen, setNotesOpen] = useState<Set<number>>(() => new Set());
  const [sheet, setSheet] = useState<"contents" | "look" | "search" | null>(null);
  const [picture, setPicture] = useState<Picture | null>(null);
  const [current, setCurrent] = useState(0);
  const [resume, setResume] = useState<SavedPlace | null>(null);
  const mode: TextMode = savedMode === "side" && !wide ? "grabar" : savedMode;
  // Կարդալիս՝ միայն 5 գլխավոր մասը, խմբագրելիս՝ բոլոր վերնագրերը (գործիքներով)
  const sections = useMemo(() => (editing ? sectionsOf(rows) : mainSectionsOf(rows)), [rows, editing]);
  const groups = useMemo(() => momentGroups(rows, landmarks), [rows, landmarks]);
  // Տողի բաժինը. վերջին բաժինը, որի առաջին տողը ≤ index (առանց տողերի վերնագրերը բաց են թողնվում)
  const sectionOf = useCallback((index: number) => [...sections].reverse().find((section) => Math.min(section.headingIndex < 0 ? Infinity : section.headingIndex, section.rows[0]?.index ?? Infinity) <= index) ?? sections[0], [sections]);
  const currentSection = sectionOf(current);
  // «Որտե՞ղ ենք». ընթացիկ պահը՝ վերջինը, որը արդեն սկսվել է
  const currentMoment = useMemo(() => {
    let found: number | null = null;
    for (const group of groups) {
      if (group.row <= current) found = group.row;
      for (const moment of group.moments) if (moment.row <= current) found = moment.row;
    }
    return found;
  }, [groups, current]);
  /** Որոնման արդյունքի տեղը՝ «Մաս · պահ»։ */
  const partOf = useCallback((index: number) => {
    const group = [...groups].reverse().find((item) => item.row <= index);
    if (!group) return TITLE;
    const moment = [...group.moments].reverse().find((item) => item.row <= index);
    return [headingText(group.title, "ashkharhabar"), moment?.title].filter(Boolean).join(" · ");
  }, [groups]);
  const sectionTitle = (section: typeof sections[number] | undefined) => section?.heading ? headingText(section.heading, mode) : TITLE;

  // Կարգավորումները՝ բրաուզերից
  useEffect(() => {
    const stored = readPreference<string>(KEY.mode, "grabar");
    setSavedMode(stored === "ashkharhabar" || stored === "side" ? stored : "grabar"); // հին «both»-ը՝ գրաբար
    const index = Math.max(0, Math.min(SIZES.length - 1, readPreference(KEY.size, DEFAULT_SIZE)));
    setSizeIndex(index);
    setLook({ font: readPreference<BookFont>(KEY.font, "book"), size: SIZES[index], compact: readPreference(KEY.compact, false) });
    setAwake(readPreference(KEY.awake, true));
    setReady(true);
  }, []);
  const wake = useWakeLock(ready && awake);
  // Անջատիչը ցույց է տալիս իրական վիճակը. մերժվել է՝ անջատված, սեղմելով՝ նորից փորձել
  const awakeShown = awake && wake.held;

  // Վերջին տեղը (3 ժամ). ինքնուրույն չենք ոլորում (տեղը կարող էր սխալ լինել), ներքևում՝ «Շարունակե՞լ…»
  useEffect(() => {
    if (!ready) return;
    window.localStorage.removeItem("patarag-book-size"); // հին բանալի
    const place = readPreference<SavedPlace | null>(KEY.place, null);
    if (location.hash || !isFreshPlace(place, Date.now()) || place.row <= 2) return;
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    setResume(place);
    return () => { history.scrollRestoration = "auto"; };
  }, [ready]);

  // Ընթացիկ տողը. վերևի գոտուց անմիջապես ներքև գտնվող տողը (ամեն ոլորումից հետո, նաև ակնթարթային թռիչքից)։
  // Պահվում է 2 վայրկյանը մեկ, ոչ ամեն ոլորման ժամանակ
  useEffect(() => {
    if (!ready) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const hit = document.elementFromPoint(window.innerWidth / 2, 110)?.closest<HTMLElement>("[data-row]");
      if (hit) setCurrent(Number(hit.dataset.row));
      else if (window.scrollY < 50) setCurrent(0);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [ready, mode, rows]);
  const currentRef = useRef(current);
  currentRef.current = current;
  useEffect(() => {
    if (!ready) return;
    let last = -1;
    const save = () => { if (currentRef.current !== last && window.scrollY > 300) { last = currentRef.current; writePreference(KEY.place, { row: last, t: Date.now() }); } };
    const timer = window.setInterval(save, 2000);
    window.addEventListener("pagehide", save);
    return () => { window.clearInterval(timer); window.removeEventListener("pagehide", save); save(); };
  }, [ready]);

  const goTo = (target: string) => {
    setSheet(null);
    setResume(null);
    // Պատուհանը փակվելուց հետո (scroll lock-ը հանվում է). հասցեում՝ #հղում (կիսվելու համար), տողը մի պահ վառվում է
    window.setTimeout(() => {
      // Գրքույկի տեսքում թաքնված տողի փոխարեն՝ հաջորդ երևացողը
      const wanted = /^r-\d+$/u.test(target) ? Number(target.slice(2)) : -1;
      const element = document.getElementById(target)
        ?? (wanted >= 0 ? [...document.querySelectorAll<HTMLElement>("[data-row]")].find((item) => Number(item.dataset.row) >= wanted) : undefined);
      if (!element) return;
      element.scrollIntoView({ block: "start" });
      history.replaceState(history.state, "", `#${target}`);
      if (!element.hasAttribute("tabindex")) element.setAttribute("tabindex", "-1");
      element.focus({ preventScroll: true });
      let row: Element = element.matches("li") ? element : element.closest("section")?.querySelector("li") ?? element;
      // Մանր վերնագրի նշանը անտեսանելի է. վառվում է հաջորդ տողը
      while (row.getBoundingClientRect().height === 0 && row.nextElementSibling) row = row.nextElementSibling;
      row.animate?.([{ backgroundColor: "rgb(217 181 111 / 32%)" }, { backgroundColor: "rgb(217 181 111 / 0%)" }], { duration: 1800, easing: "ease-out" });
    }, 60);
  };
  const toggleNotes = useCallback((index: number) => setNotesOpen((previous) => {
    const next = new Set(previous);
    if (next.has(index)) next.delete(index); else next.add(index);
    return next;
  }), []);
  const toggle = useCallback((index: number) => setOpened((previous) => {
    const next = new Set(previous);
    if (next.has(index)) next.delete(index); else next.add(index);
    return next;
  }), []);
  const toggleWhole = useCallback((index: number) => setWholeOpen((previous) => {
    const next = new Set(previous);
    if (next.has(index)) next.delete(index); else next.add(index);
    return next;
  }), []);
  /** Որոնման արդյունքը. տողին է գնում, անհրաժեշտության դեպքում բացում է ամբողջ աղոթքը կամ թարգմանությունը։ */
  const pick = ({ row, field }: SearchPick) => {
    if (field === "full") setWholeOpen((previous) => new Set(previous).add(row));
    if ((field === "a" && mode === "grabar") || (field === "g" && mode === "ashkharhabar")) setOpened((previous) => new Set(previous).add(row));
    goTo(`r-${row}`);
  };
  const closeSheet = useCallback(() => setSheet(null), []);
  const chooseMode = (next: TextMode) => { setSavedMode(next); setOpened(new Set()); writePreference(KEY.mode, next); };
  const resize = (step: number) => {
    const next = Math.max(0, Math.min(SIZES.length - 1, sizeIndex + step));
    setSizeIndex(next);
    setLook((value) => ({ ...value, size: SIZES[next] }));
    writePreference(KEY.size, next);
  };
  const setFont = (font: BookFont) => { setLook((value) => ({ ...value, font })); writePreference(KEY.font, font); };
  const setCompact = (compact: boolean) => { setLook((value) => ({ ...value, compact })); writePreference(KEY.compact, compact); };
  const setAwakeChoice = (on: boolean) => { setAwake(on); writePreference(KEY.awake, on); };

  return (
    <PageShell>
      <SiteNav tools={<>
        {editing ? <button type="button" className={fab} onClick={() => setHistoryOpen(true)} aria-label="Պատմություն" title="Պատմություն"><History aria-hidden="true" size={19} /></button> : null}
        {canEdit ? (
          <button type="button" className={`${fab} ${editing ? "!border-[rgb(217_181_111/80%)] !bg-[rgb(217_181_111/30%)]" : ""}`} onClick={() => switchEditing(!editing)} aria-pressed={editing} aria-label="Խմբագրման ռեժիմ" title="Խմբագրման ռեժիմ"><Pencil aria-hidden="true" size={19} /></button>
        ) : null}
        <button type="button" className={fab} onClick={() => setSheet("search")} aria-label="Որոնել" title="Որոնել"><Search aria-hidden="true" size={20} /></button>
        <button type="button" className={fab} onClick={() => setSheet("contents")} aria-label="Որտե՞ղ ենք. Պատարագի մասերը" title="Որտե՞ղ ենք"><ListOrdered aria-hidden="true" size={20} /></button>
        <button type="button" className={fab} onClick={() => setSheet("look")} aria-label="Կարգավորումներ. լեզու, տառ, էկրան" title="Կարգավորումներ"><Settings aria-hidden="true" size={20} /></button>
      </>} />
      <style>{PAPER_CSS}</style>
      <PageHeader backTo="/" backLabel="Գլխավոր" title={TITLE} />
      <p className="m-0 px-1 text-center text-[14px] leading-[1.6] text-muted">
        Սեղմեք տողի վրա՝ {mode === "ashkharhabar" ? "գրաբար բնագիրը" : "աշխարհաբար թարգմանությունը"} տեսնելու համար։ Ժողովրդի պատասխաններն ընդգծված են։
      </p>

      <p className="m-0 mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[13px] text-muted" aria-label="Նշաններ">
        {Object.entries(SIGNS).slice(0, 3).map(([sign, label]) => <span key={sign}><span className="font-semibold text-gold-bright" aria-hidden="true">{sign}</span> {label}</span>)}
      </p>

      <section className="paper-card mt-4 grid gap-2 rounded-card p-4" aria-labelledby="patarag-source">
        <h2 id="patarag-source" className="m-0 inline-flex items-center gap-1.5 text-[13px] font-semibold text-gold"><BookOpen aria-hidden="true" size={15} />Աղբյուրը</h2>
        {SOURCE_COVER ? <img className="mx-auto block h-auto w-full max-w-[220px] rounded-button" src={SOURCE_COVER.src} width={SOURCE_COVER.w} height={SOURCE_COVER.h} alt="Գրքույկի շապիկը" loading="lazy" decoding="async" /> : null}
        <p className="m-0 text-[13.5px] leading-relaxed text-muted">
          Գրաբար տեքստը բառ առ բառ, առանց փոփոխության, թվայնացված է Սուրբ Պատարագի տպագիր գրքույկից։ Աշխարհաբար թարգմանությունը,
          «Ի՞նչ է կատարվում» բացատրությունները, նկարներն ու նոտաները օժանդակ են՝ Պատարագամատույցի մեկ այլ հրատարակությունից։
        </p>
        <p className="m-0 text-[13.5px] leading-relaxed text-muted">Եկեղեցում մատուցվող Պատարագը որոշ տեղերում կարող է տարբերվել՝ ըստ օրվա, տոնի կամ եկեղեցու սովորության։</p>
      </section>

      {editing ? (
        <button type="button" className="mt-3 inline-flex min-h-9 cursor-pointer items-center gap-1 self-start rounded-button border border-edge bg-subtle px-3 text-[13px] font-semibold text-ink" onClick={() => setInsertAfter(-1)}><Plus aria-hidden="true" size={14} />Ավելացնել ամենասկզբում</button>
      ) : null}

      {canEdit && saving ? (
        <div className="paper-sheet fixed right-[84px] bottom-[calc(var(--tg-inset-bottom,0px)+20px)] left-3 z-30 mx-auto w-fit rounded-card px-4 py-2 text-[13px] text-ink shadow-lg" role="status">{saving}</div>
      ) : null}
      {resume ? (
        <div className="paper-sheet fixed right-[84px] bottom-[calc(var(--tg-inset-bottom,0px)+20px)] left-3 z-20 mx-auto flex max-w-[440px] items-center gap-2 rounded-card py-1.5 pr-1.5 pl-4 text-[14px] shadow-lg" role="status">
          <span className="min-w-0 flex-1 text-muted">Շարունակե՞լ՝ <span className="text-ink">{sectionTitle(sectionOf(resume.row))}</span></span>
          <button type="button" className={`${segment} ${segmentOn} !flex-none px-4`} onClick={() => goTo(`r-${resume.row}`)}>Շարունակել</button>
          <button type="button" className={`${segment} !flex-none px-3`} onClick={() => setResume(null)} aria-label="Ոչ">✕</button>
        </div>
      ) : null}

      {sections.map((section) => {
        const visible = editing ? section.rows : section.rows.filter(({ row }) => visibleIn(row, mode, view));
        // Երեքսրբեան. այս օրվա տարբերակը, մյուսները՝ փակ «Այլ օրերին» ցանկում
        const dayRows = editing ? [] : visible.filter(({ row }) => row.day);
        const chosen = dayRows.some(({ row }) => row.day === today.key) ? today.key : null;
        const others = chosen ? dayRows.filter(({ row }) => row.day !== chosen) : [];
        const firstChosen = chosen ? dayRows.find(({ row }) => row.day === chosen)?.index : undefined;
        const lastDay = chosen ? dayRows.at(-1)?.index : undefined;
        const rowOf = ({ row, index }: (typeof visible)[number], previous?: BookRow) => (
          <Row key={index} row={row} index={index} mode={mode} view={view} look={look} open={opened.has(index)} whole={wholeOpen.has(index)} onWhole={toggleWhole} notesOpen={notesOpen.has(index)} continued={!editing && sameVoice(previous, row)} music={music} onToggle={toggle} onNotes={toggleNotes} onShow={setPicture} onQuickEdit={quickEdit} onQuickDelete={quickEdit ? deleteRow : undefined} />
        );
        const heading = section.heading;
        return (
          <section key={section.id} id={section.id} className="mt-6 grid scroll-mt-24 gap-2">
            {heading ? (
              <header id={`r-${section.headingIndex}`} data-row={section.headingIndex} {...(heading.check ? { "data-check": "" } : {})} {...(quickEdit ? { "data-edit": "" } : {})} className="relative scroll-mt-24 rounded-button px-1 outline-none">
                {quickEdit ? <button type="button" className="absolute top-0 right-0 grid size-8 cursor-pointer place-items-center rounded-full border border-edge bg-subtle text-muted" aria-label="Խմբագրել վերնագիրը" onClick={() => quickEdit(section.headingIndex)}><Pencil aria-hidden="true" size={13} /></button> : null}
                {quickEdit ? <button type="button" className="absolute top-0 right-9.5 grid size-8 cursor-pointer place-items-center rounded-full border border-edge bg-subtle text-[#b3261e]" aria-label="Ջնջել վերնագիրը" onClick={() => deleteRow(section.headingIndex)}><Trash2 aria-hidden="true" size={13} /></button> : null}
                {heading.level === 1
                  ? <h2 className="m-0 font-noto text-[22px] leading-tight font-semibold text-gold-bright">{headingText(heading, mode)}</h2>
                  : <h3 className={`m-0 font-noto font-semibold text-gold ${heading.level === 2 ? "text-[17px]" : "text-[15px]"}`}>{headingText(heading, mode)}</h3>}
                {editing ? <ol className="paper-card m-0 mt-1 list-none overflow-hidden rounded-card p-0">{tools(section.headingIndex)}</ol> : null}
              </header>
            ) : null}
            {visible.length ? (
              <ol className="paper-card m-0 list-none overflow-hidden rounded-card p-0 pb-1">
                {visible.map((item, at) => {
                  const { row, index } = item;
                  const hidden = others.includes(item);
                  return [
                    index === firstChosen ? <li key={`day-${index}`} className="px-4 pt-3 text-[12.5px] font-semibold text-gold-bright">{today.line}</li> : null,
                    hidden ? null : rowOf(item, index === firstChosen ? undefined : visible[at - 1]?.row),
                    hidden ? null : tools(index),
                    index === lastDay ? (
                      <li key={`days-${index}`} className="px-4 pt-3">
                        <details className="rounded-button border border-edge bg-subtle">
                          <summary className="cursor-pointer px-3 py-2 text-[13.5px] font-semibold text-gold-bright">Այլ օրերին</summary>
                          <ol className="m-0 list-none p-0 pb-2">{others.map((other, place) => rowOf(other, others[place - 1]?.row))}</ol>
                          <p className="m-0 px-3 pb-2 text-[12px] text-faint">Օրը որոշվում է Զատկի և տոների հաշվարկով։ ⚑ Հարց 13</p>
                        </details>
                      </li>
                    ) : null,
                  ];
                })}
              </ol>
            ) : null}
          </section>
        );
      })}

      <p className="mx-auto mt-7 mb-0 max-w-[560px] text-center text-[11.5px] leading-relaxed text-faint">
        ⚑ Ճշտել. տեքստը ստուգվում է հոգևորականի կողմից։
      </p>

      <BottomSheet open={sheet === "contents"} onClose={() => setSheet(null)} label="Որտե՞ղ ենք" className="!max-h-[75svh] gap-3 p-4" swipeToClose>
        <h2 className="m-0 text-[15px] font-semibold text-ink">Որտե՞ղ ենք</h2>
        <p className="m-0 -mt-2 text-[12.5px] text-muted">Պատարագի 5 մասը և նրանց պահերը. սեղմեք՝ այնտեղ անցնելու համար։</p>
        <ol className="m-0 grid list-none gap-3 p-0" ref={(list) => { if (list && sheet === "contents") requestAnimationFrame(() => list.querySelector("[aria-current]")?.scrollIntoView({ block: "center" })); }}>
          {groups.map((group, number) => {
            const here = currentMoment === group.row;
            return (
              <li key={group.row} className="grid gap-1">
                <button type="button" className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-button border-0 px-2 text-left ${here ? "bg-[rgb(217_181_111/18%)]" : "bg-transparent"}`} aria-current={here ? "true" : undefined} onClick={() => goTo(`r-${group.row}`)}>
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold ${group.row <= current ? "bg-gold text-white" : "border border-[rgb(217_181_111/60%)] text-gold-bright"}`} aria-hidden="true">{number + 1}</span>
                  <span className="min-w-0 flex-1 font-noto text-[15.5px] font-semibold text-ink">{headingText(group.title, "ashkharhabar")}</span>
                  {here ? <span className="shrink-0 rounded-chip bg-gold px-1.5 py-0.5 text-[11px] font-bold text-white">Հիմա</span> : null}
                </button>
                {group.moments.length ? (
                  <ol className="m-0 ml-[22px] grid list-none gap-0.5 border-l-2 border-[rgb(217_181_111/35%)] py-0.5 pl-3">
                    {group.moments.map((moment) => {
                      const now = currentMoment === moment.row;
                      const past = moment.row < current && !now;
                      return (
                        <li key={moment.row}>
                          <button type="button" className={`relative flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-button border-0 px-2 text-left text-[14px] ${now ? "bg-[rgb(217_181_111/18%)] font-semibold text-ink" : past ? "bg-transparent text-muted" : "bg-transparent text-ink"}`} aria-current={now ? "true" : undefined} onClick={() => goTo(`r-${moment.row}`)}>
                            <span className={`absolute -left-[19px] size-2.5 rounded-full ${now ? "bg-gold-bright ring-4 ring-[rgb(217_181_111/30%)]" : past ? "bg-[rgb(217_181_111/70%)]" : "border-2 border-[rgb(217_181_111/60%)] bg-[var(--sheet-bg)]"}`} aria-hidden="true" />
                            <span className="min-w-0 flex-1">{moment.title}</span>
                            {now ? <span className="shrink-0 rounded-chip bg-gold px-1.5 py-0.5 text-[11px] font-bold text-white">Հիմա</span> : null}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                ) : null}
              </li>
            );
          })}
        </ol>
      </BottomSheet>
      <PataragSearch open={sheet === "search"} onClose={closeSheet} rows={rows} landmarks={landmarks} partOf={partOf} onPick={pick} />

      <BottomSheet open={sheet === "look"} onClose={() => setSheet(null)} label="Կարգավորումներ" className="gap-4 p-4" swipeToClose>
        <h2 className="m-0 text-[15px] font-semibold text-ink">Կարգավորումներ</h2>
        <section className="grid gap-1.5">
          <h2 className={sheetTitle}>Լեզու</h2>
          <div className="paper-card flex gap-1 rounded-card p-1.5" role="group" aria-label="Լեզու">
            {([["grabar", "Գրաբար"], ["ashkharhabar", "Աշխարհաբար"], ...(wide ? [["side", "Կողք կողքի"]] : [])] as Array<[TextMode, string]>).map(([value, label]) => (
              <button key={value} type="button" className={`${segment} ${mode === value ? segmentOn : ""}`} aria-pressed={mode === value} onClick={() => chooseMode(value)}>{label}</button>
            ))}
          </div>
        </section>
        <section className="grid gap-1.5">
          <h2 className={sheetTitle}>Տառատեսակ</h2>
          <div className="paper-card flex gap-1 rounded-card p-1.5" role="group" aria-label="Տառատեսակ">
            <button type="button" className={`${segment} font-book ${look.font === "book" ? segmentOn : ""}`} aria-pressed={look.font === "book"} onClick={() => setFont("book")}>Գրքային</button>
            <button type="button" className={`${segment} font-sans ${look.font === "plain" ? segmentOn : ""}`} aria-pressed={look.font === "plain"} onClick={() => setFont("plain")}>Պարզ</button>
          </div>
        </section>
        <section className="grid gap-1.5">
          <h2 className={sheetTitle}>Տառի չափ</h2>
          <div className="flex items-center gap-2">
            <button type="button" className={roundButton} onClick={() => resize(-1)} disabled={sizeIndex === 0} aria-label="Փոքրացնել տառը"><Minus aria-hidden="true" size={16} /></button>
            <span className="min-w-12 text-center text-[14px] font-semibold text-ink" aria-live="polite">{look.size}</span>
            <button type="button" className={roundButton} onClick={() => resize(1)} disabled={sizeIndex === SIZES.length - 1} aria-label="Մեծացնել տառը"><Plus aria-hidden="true" size={16} /></button>
            <button type="button" className={`${segment} ml-auto !flex-none px-4 ${look.compact ? segmentOn : ""}`} aria-pressed={look.compact} onClick={() => setCompact(!look.compact)}>Կոմպակտ</button>
          </div>
        </section>
        <button type="button" className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-button border-0 bg-subtle px-4 text-left text-[14px] text-ink" role="switch" data-wake-switch aria-checked={awakeShown} onClick={() => (awake && !wake.held ? wake.retry() : setAwakeChoice(!awake))}>
          <span><span className="font-semibold">Էկրանը չմարի</span><span className="block text-[12.5px] text-muted">Պատարագի ընթացքում հեռախոսը չի քնի</span></span>
          <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${awakeShown ? "bg-gold" : "bg-[rgb(120_86_40/25%)]"}`} aria-hidden="true">
            <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${awakeShown ? "left-[18px]" : "left-0.5"}`} />
          </span>
        </button>
      </BottomSheet>

      <BottomSheet open={Boolean(picture)} onClose={() => setPicture(null)} label={picture?.caption ?? "Նկար"} className={`gap-2 p-3 ${picture?.wide ? "!max-w-[960px]" : ""}`} swipeToClose>
        {picture ? <>
          <div className="overflow-x-auto rounded-button patarag-paper p-2">
            <img className={`block h-auto ${picture.wide ? "w-full min-w-[640px]" : "w-full"}`} src={picture.src} alt={picture.caption} />
          </div>
          <p className="m-0 text-center text-[13px] text-muted">{picture.caption}</p>
        </> : null}
      </BottomSheet>
      {canEdit ? <>
        <KindPicker open={insertAfter !== null} onClose={() => setInsertAfter(null)} onPick={(kind) => {
          const { row, at } = insertRow(rows, insertAfter ?? -1, kind);
          setInsertAfter(null);
          setTarget({ at, row, fresh: true });
        }} />
        {target ? <RowEditor initial={target.row} music={music} title={target.fresh ? "Նոր տող" : "Խմբագրել"} onSave={saveRow} onClose={() => setTarget(null)} onDelete={target.fresh ? undefined : () => { const at = target.at; setTarget(null); deleteRow(at); }} /> : null}
        <HistorySheet open={historyOpen} onClose={() => setHistoryOpen(false)} onRestore={restore} onUndo={undo} />
        <ConfirmSheet ask={ask} onClose={() => setAsk(null)} />
      </> : null}
    </PageShell>
  );
}
