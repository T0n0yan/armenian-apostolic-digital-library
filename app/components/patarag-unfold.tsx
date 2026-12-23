// Պատարագամատույցի հանգիստ բացվող մասերը. թարգմանությունը տողի տակ, «Ի՞նչ է կատարվում», նոտաները, «Այլ օրերին»։
import { Info } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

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
    const clear = run.current ? Number(getComputedStyle(element).opacity) : open ? 0 : 1;
    run.current?.cancel();
    const full = element.scrollHeight;
    const next = element.animate(
      [{ height: `${now}px`, opacity: clear }, { height: `${open ? full : 0}px`, opacity: open ? 1 : 0 }],
      { duration: Math.min(520, 300 + full / 6), easing: "cubic-bezier(.33, 0, .2, 1)", fill: "forwards" },
    );
    run.current = next;
    next.onfinish = () => { run.current = null; if (open) next.cancel(); else setKept(false); };
  }, [open, kept, atOnce]);
  if (keep) return <div ref={box} id={id} className="overflow-hidden" {...(kept ? {} : { hidden: "until-found" as unknown as boolean })}>{children}</div>;
  return kept ? <div ref={box} id={id} className="overflow-hidden">{children}</div> : null;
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
