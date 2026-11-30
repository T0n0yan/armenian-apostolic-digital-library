// Բացվող քարտի (<details>) սահուն բացում/փակում։
// Բարձրությունը (height) ՉԻ անիմացվում. դա ամեն կադրում ամբողջ էջը վերադասավորում էր, և հեռախոսում կտրտվում էր։
// Փոխարենը. քարտը տեսողականորեն «աճում/փոքրանում» է clip-path-ով, ներքևի քարտերը սահում են transform-ով
// (նույն արագությամբ, ուստի կպած են մնում), իսկ տեքստը fade-in / fade-out է լինում։ Էջը դասավորվում է միայն մեկ անգամ։

const DURATION = 380;
const EASE = "cubic-bezier(.32, .72, 0, 1)";
/** Ընթացիկ անիմացիայի ավարտը (արագ կրկնակի սեղմման դեպքում՝ միանգամից ավարտին հասցնելու համար)։ */
const running = new WeakMap<HTMLDetailsElement, () => void>();

/** Էջում տարրից հետո եկողները (իր և ծնողների հաջորդ քույր-եղբայրները), միայն էկրանին մոտ գտնվողները։ */
function followers(element: Element) {
  const list: HTMLElement[] = [];
  const limit = window.innerHeight * 1.5;
  for (let node: Element | null = element; node && node !== document.body; node = node.parentElement) {
    for (let next = node.nextElementSibling; next; next = next.nextElementSibling) {
      if (next instanceof HTMLElement && next.getBoundingClientRect().top < limit) list.push(next);
    }
  }
  return list;
}

/** Ներքևից կտրող clip-path (կողքերից և վերևից՝ ազատ, որ ստվերը չկտրվի)։ */
function clip(element: HTMLElement, bottom: number) {
  const radius = getComputedStyle(element).borderBottomLeftRadius || "0px";
  return `inset(-30px -30px ${Math.max(0, bottom)}px -30px round ${radius})`;
}

/** Բացում կամ փակում է քարտը սահուն։ */
export function toggleDetails(details: HTMLDetailsElement, open = !details.open) {
  // Նախորդ անիմացիան (արագ կրկնակի սեղմում)՝ միանգամից ավարտին
  running.get(details)?.();
  if (details.open === open) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof details.animate !== "function";
  if (calm) { details.open = open; return; }

  // Քարտը և նրան պարունակող ընդհանուր քարտը (ՀՏՀ-ի ցանկ), որոնք նույնպես աճում են
  const boxes = [details, details.parentElement?.closest<HTMLElement>("[data-smooth-box]")].filter((box): box is HTMLElement => !!box);
  const moving = followers(details);
  const body = details.querySelector<HTMLElement>(":scope > .guide-card-body");
  const lead = details.querySelector<HTMLElement>(":scope > summary [data-closed-only]");

  // Երկու վիճակի չափերը՝ մեկ անգամ (փակ տեքստը արդեն դասավորված է, app.css)
  const heights = (state: boolean) => {
    details.open = state;
    return { boxes: boxes.map((box) => box.offsetHeight), tops: moving.map((element) => element.getBoundingClientRect().top) };
  };
  const closed = heights(false);
  const opened = heights(true);
  const options = { duration: DURATION, easing: EASE, fill: "forwards" as const };
  const animations: Animation[] = [];

  if (open) {
    // Բաց վիճակում ենք. սկսում ենք փակի տեսքից և հասնում բացին
    boxes.forEach((box, index) => animations.push(box.animate([{ clipPath: clip(box, opened.boxes[index] - closed.boxes[index]) }, { clipPath: clip(box, 0) }], options)));
    moving.forEach((element, index) => {
      const shift = closed.tops[index] - opened.tops[index];
      if (Math.abs(shift) >= 1) animations.push(element.animate([{ transform: `translateY(${shift}px)` }, { transform: "translateY(0)" }], options));
    });
    if (body) animations.push(body.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: DURATION, delay: 60, easing: "ease-out", fill: "backwards" }));
    settle(details, animations, () => {});
    return;
  }

  // Փակել. մնում ենք բաց վիճակում, մինչև անիմացիան ավարտվի, հետո՝ փակում
  boxes.forEach((box, index) => animations.push(box.animate([{ clipPath: clip(box, 0) }, { clipPath: clip(box, opened.boxes[index] - closed.boxes[index]) }], options)));
  moving.forEach((element, index) => {
    const shift = closed.tops[index] - opened.tops[index];
    if (Math.abs(shift) >= 1) animations.push(element.animate([{ transform: "translateY(0)" }, { transform: `translateY(${shift}px)` }], options));
  });
  if (body) animations.push(body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DURATION * 0.6, easing: "ease-in", fill: "forwards" }));
  settle(details, animations, () => {
    details.open = false;
    lead?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
  });
}

/** Անիմացիաների ավարտը՝ մեկ անգամ (կամ ժամանակին, կամ կրկնակի սեղմելիս՝ միանգամից)։ */
function settle(details: HTMLDetailsElement, animations: Animation[], last: () => void) {
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    last();
    // Նույն պահին՝ վերջնական վիճակ և անիմացիաների հեռացում, որ ոչինչ չցատկի
    animations.forEach((animation) => animation.cancel());
    if (running.get(details) === end) running.delete(details);
  };
  running.set(details, end);
  const longest = animations.reduce<Animation | null>((best, animation) => (!best || Number(animation.effect?.getComputedTiming().endTime) > Number(best.effect?.getComputedTiming().endTime) ? animation : best), null);
  if (longest) longest.onfinish = end; else end();
}

/** React-ի summary onClick-ի համար։ */
export function onSummaryClick(event: { preventDefault(): void; currentTarget: Element }) {
  const details = event.currentTarget.parentElement;
  if (!(details instanceof HTMLDetailsElement)) return;
  event.preventDefault();
  toggleDetails(details);
}
