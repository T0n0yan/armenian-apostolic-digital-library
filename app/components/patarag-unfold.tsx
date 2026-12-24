// Պատարագամատույցի հանգիստ բացվող մասերը. թարգմանությունը տողի տակ, «Ի՞նչ է կատարվում», նոտաները, «Այլ օրերին»։
import { Info } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import "./patarag.css";

/** Բացվում և փակվում է սահուն. փակելիս պարունակությունը մնում է, մինչև շարժումն ավարտվի։ `keep`՝ փակն էլ մնում է էջում (որոնման համար), `atOnce`՝ բացել առանց շարժման։ */
export function Unfold({ open, id, keep, atOnce, children }: { open: boolean; id?: string; keep?: boolean; atOnce?: boolean; children: ReactNode }) {
  const [kept, setKept] = useState(open);
  if (open && !kept) setKept(true);
  const box = useRef<HTMLDivElement>(null);
  const was = useRef(false);
  const run = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element || was.current === open) return;
    was.current = open;
    if (atOnce || matchMedia("(prefers-reduced-motion: reduce)").matches) { if (!open) setKept(false); return; }
    // Կես ճանապարհին նորից սեղմելիս շարունակում ենք այն չափից, որում է
    const now = run.current ? element.getBoundingClientRect().height : open ? 0 : element.scrollHeight;
    const clear = run.current && element.firstElementChild ? Number(getComputedStyle(element.firstElementChild).opacity) : open ? 0 : 1;
    run.current?.cancel();
    const full = element.scrollHeight;
    const duration = Math.min(560, 320 + full / 6);
    // Տեղը բացվում է առաջինը, տեքստը երևում է հետո (փակելիս՝ հակառակը), ստորին եզրը փափուկ է. տառը մեջտեղից չի կտրվում
    const next = element.animate(
      [{ height: `${now}px`, maskSize: "100% 100%" }, { height: `${open ? full : 0}px`, maskSize: open ? "100% calc(100% + 2.5rem)" : "100% 100%" }],
      { duration, delay: open ? 0 : duration * 0.2, easing: "cubic-bezier(.33, 0, .2, 1)", fill: "both" },
    );
    element.firstElementChild?.animate(
      open ? [{ opacity: clear }, { opacity: clear, offset: 0.3 }, { opacity: 1 }] : [{ opacity: clear }, { opacity: 0 }],
      { duration: open ? duration : duration * 0.6, easing: "ease-out", fill: open ? "none" : "forwards" },
    );
    element.dataset.moving = "";
    run.current = next;
    next.onfinish = () => { run.current = null; if (open) { next.cancel(); delete element.dataset.moving; } else setKept(false); };
  }, [open, kept, atOnce]);
  const inner = <div className="flow-root">{children}</div>;
  if (keep) return <div ref={box} id={id} className="patarag-unfold" {...(kept ? {} : { hidden: "until-found" as unknown as boolean })}>{inner}</div>;
  return kept ? <div ref={box} id={id} className="patarag-unfold">{inner}</div> : null;
}

/** «Ի՞նչ է կատարվում»՝ փոքր կոճակ, տակը՝ բացատրությունը։ */
export function Explain({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <>
    <button type="button" className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-[0.8125rem] font-semibold text-muted" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      <Info aria-hidden="true" size={15} />Ի՞նչ է կատարվում
    </button>
    <Unfold open={open} id={id}><p className="m-0 mt-1 whitespace-pre-line rounded-button bg-subtle px-3 py-2 text-[0.8438rem] leading-snug text-muted">{text}</p></Unfold>
  </>;
}

/** «Այլ օրերին»՝ մյուս օրերի տարբերակները։ */
export function OtherDays({ children, note }: { children: ReactNode; note: string }) {
  const [{ open, atOnce }, setState] = useState({ open: false, atOnce: false });
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    // Որոնումից կամ հղումից եկել են այստեղի տողին (patarag.tsx, goTo)
    const show = () => flushSync(() => setState({ open: true, atOnce: true }));
    element?.addEventListener("beforematch", show);
    return () => element?.removeEventListener("beforematch", show);
  }, []);
  return <div ref={root} className="rounded-button border border-edge bg-subtle">
    <button type="button" className="min-h-10 w-full cursor-pointer border-0 bg-transparent px-3 py-2 text-left text-[0.8438rem] font-semibold text-gold-bright" aria-expanded={open} onClick={() => setState({ open: !open, atOnce: false })}>Այլ օրերին</button>
    <Unfold open={open} atOnce={atOnce} keep>
      <ol className="m-0 list-none p-0 pb-2">{children}</ol>
      <p className="m-0 px-3 pb-2 text-[0.75rem] text-faint">{note}</p>
    </Unfold>
  </div>;
}

// Ինչ է անում այս ֆայլը. /liturgy էջի սահուն բացվող մասերը. կանչում է routes/patarag.tsx-ը։
