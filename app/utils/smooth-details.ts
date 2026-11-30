// Բացվող քարտի (<details>) սահուն բացում/փակում։
// Բարձրությունը (height) ՉԻ անիմացվում. դա ամեն կադրում ամբողջ էջը վերադասավորում էր, և հեռախոսում կտրտվում էր։
// Փոխարենը. քարտը տեսողականորեն «աճում/փոքրանում» է clip-path-ով, ներքևի տարրերը սահում են transform-ով,
// տեքստը fade-in / fade-out է լինում։ Ամենը թարմանում է նույն կադրում (requestAnimationFrame), որ քարտի եզրը
// և ներքևի քարտերը միշտ կպած մնան։ Էջը դասավորվում է միայն մեկ անգամ՝ սկզբում։

const DURATION = 460;
/** Փափուկ սկիզբ և փափուկ ավարտ (ease-in-out). առաջին կադրը ծանր է, և արագ սկիզբը «ցատկ» էր թվում։ */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Ընթացիկ անիմացիայի ավարտը (արագ կրկնակի սեղմման դեպքում՝ միանգամից ավարտին հասցնելու համար)։ */
const running = new WeakMap<HTMLDetailsElement, () => void>();

/** Էջում տարրից հետո եկողները (իր և ծնողների հաջորդ քույր-եղբայրները)։ */
function followers(element: Element) {
  const list: HTMLElement[] = [];
  for (let node: Element | null = element; node && node !== document.body; node = node.parentElement) {
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) if (next instanceof HTMLElement) list.push(next);
  }
  return list;
}

/** Բացում կամ փակում է քարտը սահուն։ */
export function toggleDetails(details: HTMLDetailsElement, open = !details.open) {
  running.get(details)?.();
  if (details.open === open) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { details.open = open; return; }

  // Քարտը և նրան պարունակող ընդհանուր քարտը (ՀՏՀ-ի ցանկ), որոնք նույնպես աճում են
  const boxes = [details, details.parentElement?.closest<HTMLElement>("[data-smooth-box]")].filter((box): box is HTMLElement => !!box);
  const radii = boxes.map((box) => getComputedStyle(box).borderBottomLeftRadius || "0px");
  const all = followers(details);
  const body = details.querySelector<HTMLElement>(":scope > .guide-card-body");
  const lead = details.querySelector<HTMLElement>(":scope > summary [data-closed-only]");

  // Երկու վիճակի չափերը՝ մեկ անգամ (փակ տեքստը արդեն դասավորված է, app.css)
  const measure = (state: boolean) => {
    details.open = state;
    return { boxes: boxes.map((box) => box.offsetHeight), tops: all.map((element) => element.getBoundingClientRect().top) };
  };
  const closed = measure(false);
  const opened = measure(true);
  // Շարժվում են միայն էկրանին երևացողները (մնացածը՝ վերջում, միանգամից իրենց տեղում են)
  const limit = window.innerHeight + 40;
  const moving = all.flatMap((element, index) => {
    const shift = closed.tops[index] - opened.tops[index];
    return Math.abs(shift) >= 1 && Math.min(closed.tops[index], opened.tops[index]) < limit ? [{ element, shift }] : [];
  });
  const cuts = boxes.map((_, index) => opened.boxes[index] - closed.boxes[index]);

  moving.forEach(({ element }) => { element.style.willChange = "transform"; });
  if (body) body.style.willChange = "opacity";

  // p՝ 0 (փակ տեսք) … 1 (բաց տեսք)
  const paint = (p: number) => {
    boxes.forEach((box, index) => { box.style.clipPath = `inset(-30px -30px ${(cuts[index] * (1 - p)).toFixed(1)}px -30px round ${radii[index]})`; });
    moving.forEach(({ element, shift }) => { element.style.transform = `translateY(${(shift * (1 - p)).toFixed(1)}px)`; });
    if (body) body.style.opacity = String(open ? clamp((p - 0.15) / 0.85) : clamp((p - 0.35) / 0.65));
  };

  let frame = 0;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    if (!open) details.open = false;
    // Նույն պահին՝ վերջնական վիճակ և ոճերի մաքրում, որ ոչինչ չցատկի
    boxes.forEach((box) => { box.style.clipPath = ""; });
    moving.forEach(({ element }) => { element.style.transform = ""; element.style.willChange = ""; });
    if (body) { body.style.opacity = ""; body.style.willChange = ""; }
    if (!open) lead?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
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
