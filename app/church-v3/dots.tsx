import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Slide } from "./types";
import "./dots.css";

/** Մատն այսքան պահելուց բացվում են անունները (մվրկ), սրանից շուտ շարժվեց՝ սովորական սքրոլ է։ */
const HOLD = 170;
/** input.ts-ի նույն սահմանը (px). կա՛մ սլայդն է քաշվում, կա՛մ անունն է ընտրվում, երկուսը միասին՝ երբեք։ */
const STILL = 5;

/** Հեռախոսի տեսքն է (layout.ts, upright)։ */
const upright = (node: HTMLElement) => node.closest<HTMLElement>("[data-upright]")?.dataset.upright === "true";
/** Համակարգչի մեծ էկրան. անունները միշտ երևում են ներքևի տողում, պատուհան պետք չէ։ */
const roomy = (node: HTMLElement) => Boolean(node.closest("[data-roomy]"));

type Props = { deck: Slide[]; index: number; pick?: (index: number) => void; open: boolean; onOpen: (open: boolean) => void };

/**
 * Սլայդերի կետերը։ Դեսկթոփում մկնիկը կետերին մոտեցնելիս բացվում են բաժինների անունները։ Հեռախոսում կետերը միայն ցույց են տալիս.
 * կպնելուց բացվում են բաժինների անունները, սահեցնում ես ու բաց թողնում ուզածիդ վրա։
 */
export function Dots({ deck, index, pick, open, onOpen }: Props) {
  const dial = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  /** Մատի տակի անունը. null՝ մատը դեռ չի շարժվել, -1՝ պատուհանից դուրս է (բաց թողնելիս ոչինչ չի փոխվի)։ */
  const [aim, setAim] = useState<number | null>(null);
  const live = useRef({ pick, onOpen });
  useEffect(() => { live.current = { pick, onOpen }; });

  useEffect(() => {
    const node = dial.current;
    const names = list.current;
    if (!node || !names) return;
    type Finger = { id: number; x: number; y: number; holding: boolean; moved: boolean };
    let finger: Finger | null = null;
    let timer = 0;
    const nameAt = (x: number, y: number) => {
      const first = names.firstElementChild!.getBoundingClientRect();
      const box = names.getBoundingClientRect();
      if (x < box.left - 24 || y < box.top - 40 || y > box.bottom + 40) return -1;
      return Math.min(names.childElementCount - 1, Math.max(0, Math.floor((y - first.top) / first.height)));
    };
    const drop = () => { window.clearTimeout(timer); finger = null; setAim(null); };
    // Մատը բարձրացնելուց հետո եկող click-ը չպիտի սեղմի այն, ինչ պատուհանի տակ է
    const swallow = () => {
      const stop = (event: Event) => { event.preventDefault(); event.stopPropagation(); };
      window.addEventListener("click", stop, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener("click", stop, true), 350);
    };
    const onDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (!event.isPrimary || event.button || !upright(node)) return;
      const inside = names.contains(target);
      const part = inside ? names : target.closest<HTMLElement>(".v3-dots");
      if (!part) return;
      const now: Finger = { id: event.pointerId, x: event.clientX, y: event.clientY, holding: false, moved: inside };
      finger = now;
      const hold = () => {
        if (finger !== now) return;
        now.holding = true;
        part.setPointerCapture?.(now.id);
        live.current.onOpen(true);
      };
      window.clearTimeout(timer);
      if (!inside) { timer = window.setTimeout(hold, HOLD); return; }
      hold();
      setAim(nameAt(event.clientX, event.clientY));
    };
    const onMove = (event: PointerEvent) => {
      if (!finger || finger.id !== event.pointerId) return;
      const far = Math.hypot(event.clientX - finger.x, event.clientY - finger.y) >= STILL;
      if (!finger.holding) { if (far) drop(); return; }
      event.stopPropagation(); // սլայդը մատի հետ չի շարժվում
      finger.moved ||= far;
      if (finger.moved) setAim(nameAt(event.clientX, event.clientY));
    };
    const onUp = (event: PointerEvent) => {
      if (!finger || finger.id !== event.pointerId) return;
      const { holding, moved } = finger;
      drop();
      if (!holding) return; // կարճ հպում. պատուհանը բացում է click-ը
      swallow();
      if (!moved) return; // պահեց ու բաց թողեց տեղում. պատուհանը մնում է բաց
      const at = nameAt(event.clientX, event.clientY);
      live.current.onOpen(false);
      if (at >= 0) live.current.pick?.(at);
    };
    const onCancel = () => { if (finger?.holding) live.current.onOpen(false); drop(); };

    node.addEventListener("pointerdown", onDown);
    node.addEventListener("pointermove", onMove);
    node.addEventListener("pointerup", onUp);
    node.addEventListener("pointercancel", onCancel);
    return () => {
      window.clearTimeout(timer);
      node.removeEventListener("pointerdown", onDown);
      node.removeEventListener("pointermove", onMove);
      node.removeEventListener("pointerup", onUp);
      node.removeEventListener("pointercancel", onCancel);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpen]);

  // Դեսկթոփ. մկնիկը կետերի վրա բացում է անունները, հեռանալիս՝ փակում (մի փոքր ուշացումով, որ չթարթի)
  const wait = useRef(0);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const hover = (on: boolean) => (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse" || upright(event.currentTarget) || roomy(event.currentTarget)) return;
    window.clearTimeout(wait.current);
    if (!on) setAim(null);
    if (on !== open) wait.current = window.setTimeout(() => live.current.onOpen(on), on ? 60 : 180);
  };

  const chosen = aim !== null && aim >= 0 ? aim : index;
  return <div className="v3-dial" ref={dial}>
    {open ? <button className="v3-shade" type="button" aria-label="Փակել բաժինների ցանկը" onClick={() => onOpen(false)} /> : null}
    <nav className="v3-dots" aria-label="Սլայդեր" data-dial onPointerEnter={hover(true)} onPointerLeave={hover(false)} onClick={(event) => { if (upright(event.currentTarget)) onOpen(true); }}>
      {deck.map((item, at) => <button key={item.id} type="button" onClick={(event) => { event.stopPropagation(); pick?.(at); }} aria-label={item.title} aria-current={at === index ? "true" : undefined}><i data-dot /><span aria-hidden="true">{item.title}</span></button>)}
    </nav>
    <div className="v3-names" ref={list} data-names data-dial role="group" aria-label="Բաժիններ" inert={!open} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
      {deck.map((item, at) => <button key={item.id} type="button" onPointerEnter={(event) => { if (event.pointerType === "mouse") setAim(at); }} onClick={(event) => { if (upright(event.currentTarget)) onOpen(false); pick?.(at); }} aria-current={at === index ? "true" : undefined} data-aim={at === chosen || undefined}><span>{item.title}</span><i /></button>)}
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. սլայդերի կետերը և բաժինների անունների պատուհանը (հեռախոսում՝ «պահիր ու սահեցրու») (դրա ապակին նկարում է glass.ts-ը)։
