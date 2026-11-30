// Բացվող քարտի (<details>) սահուն բացում/փակում՝ միայն transform և opacity (FLIP)։
// Բարձրությունը (height) ՉԻ անիմացվում. դա ամեն կադրում ամբողջ էջը վերադասավորում էր, և հեռախոսում կտրտվում էր։
// Քարտը բացվում է միանգամից, իսկ դրանից ներքև եղածները սահում են նոր տեղը (GPU-ով, առանց վերադասավորման)։

const EASE = "cubic-bezier(.2, .7, .2, 1)";
const DURATION = 300;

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

/** Բացում կամ փակում է քարտը սահուն։ Summary-ի onClick-ում՝ event.preventDefault()-ից հետո։ */
export function toggleDetails(details: HTMLDetailsElement, open = !details.open) {
  if (details.open === open) return;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof details.animate !== "function";
  const moving = calm ? [] : followers(details);
  const before = moving.map((element) => element.getBoundingClientRect().top);
  details.open = open;
  if (calm) return;
  // Մեկ վերադասավորում (ոչ թե ամեն կադրում). հետո՝ միայն transform
  moving.forEach((element, index) => {
    const shift = before[index] - element.getBoundingClientRect().top;
    if (Math.abs(shift) < 1) return;
    element.animate([{ transform: `translateY(${shift}px)` }, { transform: "translateY(0)" }], { duration: DURATION, easing: EASE });
  });
  if (open) {
    details.querySelector<HTMLElement>(":scope > .guide-card-body")?.animate(
      [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "translateY(0)" }],
      { duration: DURATION - 40, easing: "ease-out" },
    );
  }
}

/** React-ի summary onClick-ի համար։ */
export function onSummaryClick(event: { preventDefault(): void; currentTarget: Element }) {
  const details = event.currentTarget.parentElement;
  if (!(details instanceof HTMLDetailsElement)) return;
  event.preventDefault();
  toggleDetails(details);
}
