// Բացվող քարտի (<details>) սահուն բացում/փակում։
// Քարտն ինքն է մեծանում/փոքրանում (իր բարձրությունը, իր կլորացված անկյուններով), ներքևի տարրերը
// բնականորեն իջնում/բարձրանում են նրա հետ։ Նախկին տարբերակը (clip-path + transform) քարտի ներքևի
// անկյունները ուղիղ էր դարձնում, իսկ ներքևի քարտերը երբեմն թռնում էին վերևինի վրա (տիրոջ դիտողությունը)։

const DURATION = 380;
const EASING = "cubic-bezier(.25,.8,.25,1)";

/** Ընթացիկ անիմացիայի ավարտը (արագ կրկնակի սեղմման դեպքում՝ միանգամից ավարտին հասցնելու համար)։ */
const running = new WeakMap<HTMLDetailsElement, () => void>();

/** Բացում կամ փակում է քարտը սահուն։ */
export function toggleDetails(details: HTMLDetailsElement, open = !details.open) {
  running.get(details)?.();
  if (details.open === open) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { details.open = open; return; }

  const body = details.querySelector<HTMLElement>(":scope > :not(summary)");
  const lead = details.querySelector<HTMLElement>(":scope > summary [data-closed-only]");
  const html = document.documentElement;
  const anchor = html.style.overflowAnchor;
  // Բրաուզերը չփոխի ոլորումը քարտի բարձրությունը փոխվելիս (այլապես էջը «ցատկում» է)
  html.style.overflowAnchor = "none";

  const start = details.getBoundingClientRect().height;
  details.open = true;
  const full = details.getBoundingClientRect().height;
  details.open = false;
  const closed = details.getBoundingClientRect().height;
  details.open = true;
  const from = open ? closed : start;
  const to = open ? full : closed;

  details.style.overflow = "hidden";
  const resize = details.animate([{ height: `${from}px` }, { height: `${to}px` }], { duration: DURATION, easing: EASING });
  const fade = body?.animate(open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: open ? DURATION : DURATION * 0.6, easing: "ease", fill: "forwards" });

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    resize.cancel();
    fade?.cancel();
    if (!open) details.open = false;
    details.style.overflow = "";
    html.style.overflowAnchor = anchor;
    if (!open) lead?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
    if (running.get(details) === finish) running.delete(details);
  };
  running.set(details, finish);
  resize.onfinish = finish;
}

/** React-ի summary onClick-ի համար։ */
export function onSummaryClick(event: { preventDefault(): void; currentTarget: Element }) {
  const details = event.currentTarget.parentElement;
  if (!(details instanceof HTMLDetailsElement)) return;
  event.preventDefault();
  toggleDetails(details);
}
