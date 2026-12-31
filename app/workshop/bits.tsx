// Փոքր կրկնվող կտորները՝ վահանակ, սահիչ, հաստատելու պատուհան։
import { Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { store } from "./store";

export function Panel({ title, text, onClose, children }: { title: string; text?: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const before = (box.current!.getRootNode() as Document | ShadowRoot).activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); before?.focus?.({ preventScroll: true }); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- միայն բացվելիս
  return (
    <section className="panel" ref={box} tabIndex={-1} aria-label={title}>
      <header><div><h2>{title}</h2>{text && <p>{text}</p>}</div><button type="button" className="round" onClick={onClose} aria-label="Փակել"><X /></button></header>
      <div className="panel-body">{children}</div>
    </section>
  );
}

/** Մեծ պատուհան՝ հարցի կամ բացատրության համար (դիտարկիչի իսկական dialog)։ */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const el = box.current; if (el && !el.open) el.showModal(); }, []);
  return <dialog ref={box} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === box.current) onClose(); }}><div className="dialog"><h2>{title}</h2>{children}</div></dialog>;
}

let last = { key: "", at: 0 };
/** «Հետ»-ը մեկ սահեցումը համարում է մեկ քայլ։ */
export function markOnce(key: string) { const now = Date.now(); if (last.key !== key || now - last.at > 900) store.mark(); last = { key, at: now }; }

const nice = (value: number, unit: string) => `${value.toLocaleString("hy-AM", { maximumFractionDigits: 2 })}${unit}`;
export function Slider({ id, name, value, min, max, step = 0.1, unit = " մ", quiet = false, onChange }: { id: string; name: string; value: number; min: number; max: number; step?: number; unit?: string; /** Չի գրվում «հետ»-ի մեջ (մոդելը չի փոխում)։ */ quiet?: boolean; onChange: (value: number) => void }) {
  const put = (next: number) => { if (!quiet) markOnce(id); onChange(Math.round(Math.min(Math.max(max, value), Math.max(min, next)) * 100) / 100); };
  return (
    <div className="slider">
      <label htmlFor={id}>{name}</label><output>{nice(value, unit)}</output>
      <div>
        <button type="button" className="round" onClick={() => put(value - step)} aria-label={`${name}՝ պակաս`}><Minus /></button>
        <input id={id} type="range" min={min} max={Math.max(max, value)} step={step} value={value} aria-valuetext={nice(value, unit)} onChange={(event) => put(Number(event.target.value))} />
        <button type="button" className="round" onClick={() => put(value + step)} aria-label={`${name}՝ շատ`}><Plus /></button>
      </div>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. պահում է ընդհանուր կտորները. կանչում են բոլոր էկրանները։
