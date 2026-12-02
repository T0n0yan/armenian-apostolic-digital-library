// Բացվող քարտի (<details>) սահուն բացում/փակում։
//
// Ինչու ոչ ուղղակի `height`-ը. բարձրությունը անիմացնելը ամեն կադրում նորից է դասավորում ամբողջ էջը։
// Չափված է staging-ում (դանդաղ հեռախոս, 6× արգելակ). `height`՝ 26–35 մվ կադրը, 70 մվ ցատկերով
// (կտրտում էր), ներքևի տարբերակը՝ 16 մվ, առանց ոչ մի ուշացած կադրի։
//
// Ինչպես է արված. էջը մեկ անգամ դասավորվում է վերջնական վիճակով (ներքևի քարտերը միանգամից իրենց
// նոր տեղում են), հետո՝
//   • քարտը «աճում/փոքրանում» է clip-path-ով՝ իր իսկական կլորացումով (միայն ներկում, ոչ դասավորում),
//   • ներքևի քարտերը սահում են transform-ով (կոմպոզիտոր, առանց ներկման)։
// Կարևոր. clip-ի ձախ/աջ եզրերը 0 են, որ ներքևի անկյունների կլորացումը ընկնի հենց քարտի եզրերին
// (նախկինում բացասական եզրերի պատճառով ներքևի անկյունները ուղիղ էին դառնում)։

const DURATION = 340;
/** Արագ սկիզբ, փափուկ ավարտ։ */
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Ընթացիկ անիմացիայի ավարտը (արագ կրկնակի սեղմման դեպքում՝ միանգամից ավարտին հասցնելու համար)։ */
const running = new WeakMap<HTMLDetailsElement, () => void>();

/** Էջում տարրից հետո եկողները (իր և ծնողների հաջորդ քույր-եղբայրները)։ */
function followers(element: Element) {
  const list: HTMLElement[] = [];
  for (let node: Element | null = element; node && node !== document.body; node = node.parentElement) {
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
      // Ֆիքսված տարրերը (մենյուի կոճակ, նվագարկիչ) էջի հետ չեն շարժվում
      if (next instanceof HTMLElement && !/fixed|sticky/.test(getComputedStyle(next).position)) list.push(next);
    }
  }
  return list;
}

/** Բացում կամ փակում է քարտը սահուն։ */
export function toggleDetails(details: HTMLDetailsElement, open = !details.open) {
  running.get(details)?.();
  if (details.open === open) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { details.open = open; return; }

  const html = document.documentElement;
  const anchor = html.style.overflowAnchor;
  // Բրաուզերը ինքը չփոխի ոլորումը, երբ էջի բարձրությունը փոխվում է
  html.style.overflowAnchor = "none";
  // Քարտը և այն պարունակող քարտը (ՀՏՀ-ի ցուցակը մեկ ընդհանուր քարտի մեջ է)՝ երկուսն էլ աճում են
  const boxes = [details, details.parentElement?.closest<HTMLElement>(".paper-card, .paper-panel")]
    .filter((box): box is HTMLElement => !!box);
  const radii = boxes.map((box) => getComputedStyle(box).borderBottomLeftRadius || "0px");
  const all = followers(details);
  // Փակ վիճակի կարճ տեքստը (երևում է միայն փակ քարտում)
  const lead = details.querySelector<HTMLElement>(":scope > summary [data-closed-only]");
  const startY = window.scrollY;

  // Երկու վիճակի չափերը՝ մեկ անգամ, մեկ կադրում։ Դիրքերը՝ էջի սկզբից, ոչ թե էկրանից
  // (էջը կարճանալիս բրաուզերը կարող է ինքը փոխել ոլորումը)։
  const measure = (state: boolean) => {
    details.open = state;
    return { heights: boxes.map((box) => box.offsetHeight), tops: all.map((element) => element.getBoundingClientRect().top + window.scrollY) };
  };
  const closed = measure(false);
  const opened = measure(true);
  if (window.scrollY !== startY) window.scrollTo(0, startY);
  const cuts = boxes.map((_, index) => opened.heights[index] - closed.heights[index]);
  const cut = cuts[0];
  if (cut <= 0) { details.open = open; html.style.overflowAnchor = anchor; return; }

  // Փակելիս էջի վերջում ոլորումը սահուն իջնում է նոր վերջին, այլապես վերջում էջը կցատկեր
  const endY = open ? startY : Math.min(startY, Math.max(0, html.scrollHeight - cut - window.innerHeight));
  // Շարժվում են միայն էկրանին մոտ գտնվողները (մնացածը վերջում միանգամից իրենց տեղում են)
  const limit = startY + window.innerHeight + 40;
  const moving = all.flatMap((element, index) => {
    const shift = closed.tops[index] - opened.tops[index];
    return Math.abs(shift) >= 1 && Math.min(closed.tops[index], opened.tops[index]) < limit ? [{ element, shift }] : [];
  });
  // Քարտերի սեղմման CSS transition-ը (transform 0,26 վրկ) այստեղ խանգարում է՝ ներքևի քարտերը
  // ուշանում էին և վերջում թռնում։ `will-change` դիտավորյալ չի դրվում. նրանից Android-ում
  // կլորացված անկյունները դառնում են ատամնավոր։
  moving.forEach(({ element }) => { element.style.transition = "none"; });

  // p՝ 0 (փակ տեսք) … 1 (բաց տեսք)
  const paint = (p: number) => {
    boxes.forEach((box, index) => { box.style.clipPath = `inset(0 0 ${(cuts[index] * (1 - p)).toFixed(1)}px 0 round ${radii[index]})`; });
    moving.forEach(({ element, shift }) => { element.style.transform = `translateY(${(shift * (1 - p)).toFixed(1)}px)`; });
    if (endY !== startY) window.scrollTo(0, endY + (startY - endY) * p);
  };

  let frame = 0;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    if (!open) details.open = false;
    if (endY !== startY) window.scrollTo(0, endY);
    boxes.forEach((box) => { box.style.clipPath = ""; });
    moving.forEach(({ element }) => { element.style.transform = ""; });
    // Փակվելուց հետո կարճ տեքստը հայտնվում է սահուն, ոչ թե միանգամից
    if (!open) lead?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
    html.style.overflowAnchor = anchor;
    // transition-ը վերադառնում է հաջորդ կադրում, երբ transform-ի հեռացումն արդեն կիրառված է
    requestAnimationFrame(() => moving.forEach(({ element }) => { element.style.transition = ""; }));
    if (running.get(details) === finish) running.delete(details);
  };
  running.set(details, finish);

  paint(open ? 0 : 1);
  const start = performance.now();
  const step = (now: number) => {
    const t = clamp((now - start) / DURATION);
    paint(open ? ease(t) : 1 - ease(t));
    if (t < 1) frame = requestAnimationFrame(step); else finish();
  };
  frame = requestAnimationFrame(step);
}

/** React-ի summary onClick-ի համար։ */
export function onSummaryClick(event: { preventDefault(): void; currentTarget: Element }) {
  const details = event.currentTarget.parentElement;
  if (!(details instanceof HTMLDetailsElement)) return;
  event.preventDefault();
  toggleDetails(details);
}
