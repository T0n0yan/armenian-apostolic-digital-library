import { ArrowLeft, Bookmark, Moon, Sun, Wind } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { bookById, type Testament } from "../../bible/books";
import type { Book } from "../../bible/engine/book";
import { lastLabel } from "../../bible/last-read";
import { type Place, placePath } from "../../bible/place";
import { applyThemePreference, THEME_STORAGE_KEY, writeStorage } from "../../utils/theme";

const isDay = () => document.documentElement.dataset.theme !== "dark";
const testamentOf = (place: Place): Testament => (place.kind === "index" ? place.testament : ("id" in place && bookById(place.id)?.testament) || "new");
const MIC_FAILED = "Միկրոֆոնը չբացվեց։ Թույլ տվեք այն բրաուզերի կարգավորումներում կամ պարզապես սեղմեք մոմին։";

/** Այսքան ժամանակում գիրքը չերևաց՝ սև էկրանի փոխարեն ցույց ենք տալիս պարզ տեքստը։ */
const PATIENCE = 20_000;
type Props = {
  place: Place;
  /** Սարքը 3D չի կարող. ցույց տալ պարզ տեքստը։ */
  onPlain: () => void;
  /** Հեռախոսն անջատեց գրաֆիկան (հիշողություն, երկար ֆոնում մնալ). գիրքը պետք է նորից ստեղծել։ */
  onLost: () => void;
};

/** 3D գիրքը և նրա կոճակները։ */
export function BibleStage({ place, onPlain, onLost }: Props) {
  const navigate = useNavigate();
  const frame = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const book = useRef<Book | null>(null);
  const start = useRef(place);
  // Շարժիչը մեկ անգամ է ստեղծվում, իսկ այս ֆունկցիաները կարող են փոխվել
  const out = useRef({ navigate, onPlain, onLost });
  useEffect(() => { out.current = { navigate, onPlain, onLost }; });
  const [here, setHere] = useState(place);
  const [day, setDay] = useState(false);
  const [mark, setMark] = useState("");
  const [mic, setMic] = useState({ on: false, power: 0 });
  const [tip, setTip] = useState("");

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    frame.current?.insertBefore(canvas, frame.current.firstChild);
    let gone = false;
    let made: Book | null = null;
    const events = {
      onPlace(next: Place) {
        setHere(next);
        void out.current.navigate(placePath(next), { preventScrollReset: true });
      },
      onLast: (last: Parameters<typeof lastLabel>[0]) => setMark(lastLabel(last)),
      onMic: (on: boolean, power: number) => setMic({ on, power: Math.round(power * 10) / 10 }),
      onTip: setTip,
    };
    // Ֆոնում նոր գրաֆիկա չենք ստեղծում (նորից կանջատվի). սպասում ենք, մինչև մարդը վերադառնա
    const lost = () => {
      if (gone) return;
      if (document.hidden) document.addEventListener("visibilitychange", lost, { once: true });
      else out.current.onLost();
    };
    canvas.addEventListener("webglcontextlost", lost);
    const patience = setTimeout(() => out.current.onPlain(), PATIENCE);
    const daylight = isDay();
    setDay(daylight);
    void import("../../bible/engine/book")
      .then(({ createBook }) => createBook(canvas, layer.current!, start.current, daylight, events))
      .then((ready) => {
        clearTimeout(patience);
        if (gone) ready?.destroy();
        else if (!ready) out.current.onPlain();
        else book.current = made = ready;
      })
      .catch((error: unknown) => {
        clearTimeout(patience);
        if (gone) return;
        reportError(error); // երևում է /admin/usage-ում (client-error-reporter.tsx)
        out.current.onPlain();
      });
    return () => {
      gone = true;
      clearTimeout(patience);
      document.removeEventListener("visibilitychange", lost);
      made?.destroy();
      book.current = null;
      canvas.remove();
    };
  }, []);

  // Բրաուզերի «Հետ» և «Առաջ» կոճակները
  const path = placePath(place);
  useEffect(() => { book.current?.follow(place); }, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!tip) return;
    const timer = setTimeout(() => setTip(""), 5000);
    return () => clearTimeout(timer);
  }, [tip]);
  // Թեման կարող է փոխվել նաև դրսից (հեռախոսի կարգավորում, արևի ժամ)
  useEffect(() => {
    const watch = new MutationObserver(() => {
      setDay(isDay());
      book.current?.setDay(isDay());
    });
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => watch.disconnect();
  }, []);

  const closed = here.kind === "closed";
  const toggleTheme = () => {
    const next = day ? "dark" : "light";
    writeStorage(THEME_STORAGE_KEY, next);
    applyThemePreference(next);
  };
  const blow = async () => {
    const wasOn = mic.on;
    if (!(await book.current?.toggleMic())) setTip(MIC_FAILED);
    else if (!wasOn) setTip("Թեթև փչեք հեռախոսի ներքևի կողմին");
  };

  return (
    <div ref={frame} className="bible-stage" data-day={day || undefined}>
      <div ref={layer} className="bible-hits" role="group" aria-label="Բաց գրքի էջ" />
      <header>
        <button type="button" aria-label={closed ? "Գլխավոր էջ" : here.kind === "index" ? "Փակել գիրքը" : "Հետ գնալ"} onClick={() => (closed ? void navigate("/") : book.current?.up())}><ArrowLeft /></button>
        <button type="button" aria-label={day ? "Միացնել մութ տեսքը" : "Միացնել լույս տեսքը"} onClick={toggleTheme}>{day ? <Moon /> : <Sun />}</button>
      </header>
      <p role="status" data-on={tip ? "" : undefined}>{tip}</p>
      <footer>
        {here.kind !== "text" && mark && <button type="button" onClick={() => book.current?.openLast()}><Bookmark className="bible-ribbon" /><span>{mark}</span></button>}
        {closed
          ? <button type="button" className="bible-open" onClick={() => void book.current?.go({ kind: "index", testament: "new" })}>Բացել</button>
          : <div role="group" aria-label="Կտակարան">
              {(["new", "old"] as const).map((testament) => (
                <button key={testament} type="button" aria-pressed={testamentOf(here) === testament} onClick={() => void book.current?.go({ kind: "index", testament })}>
                  {testament === "new" ? "Նոր" : "Հին"}
                </button>
              ))}
            </div>}
        {!day && <button type="button" className="bible-mic" aria-pressed={mic.on} style={{ "--power": mic.power } as CSSProperties} onClick={() => void blow()}><Wind /><span>Փչել</span></button>}
      </footer>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. 3D գրքի պատյանը React-ում՝ կոճակներ, հուշում, հասցե։ Շարժիչը՝ app/bible/engine/book.ts։ Կանչում է routes/bible.tsx-ը։
