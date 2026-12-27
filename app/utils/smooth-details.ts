// Բացվող քարտի (<details>) սահուն բացում/փակում։
//
// Երեք տարբերակ է չափվել staging-ում, դանդաղ հեռախոսի պայմաններում (6× արգելակ).
//   • `height`-ի անիմացիա՝ 26–35 մվ կադրը, 70 մվ ցատկերով (ամեն կադրում ամբողջ էջը նորից է դասավորվում),
//   • clip-path՝ ձեռքով, requestAnimationFrame-ով՝ 16 մվ, բայց անիմացիայի ընթացքում հիմնական թելը
//     զբաղված է 50–120 մվ։ 60 հերցի դեպքում չի երևում, 120 հերցի էկրանին՝ երևում է կտրտում,
//     իսկ թույլ հեռախոսում՝ ավելի վատ,
//   • ներքևի տարբերակը (Web Animations API)՝ հիմնական թելի աշխատանքը 0 մվ։ Չափված է նաև
//     ուղիղ՝ հիմնական թելը 200 մվ արհեստականորեն զբաղեցնելիս անիմացիան շարունակում է գնալ
//     (7 նոր կադր), այսինքն բրաուզերն այն տանում է կոմպոզիտորի վրա, ոչ թե JS-ի։
//
// Ինչպես է արված. էջը մեկ անգամ դասավորվում է վերջնական վիճակով (ներքևի քարտերը միանգամից իրենց
// նոր տեղում են), հետո բրաուզերին տրվում են երկու հատ պատրաստ անիմացիա՝
//   • քարտը «աճում/փոքրանում» է clip-path-ով՝ իր իսկական կլորացումով,
//   • ներքևի քարտերը սահում են transform-ով։
// JS-ը կադրերի մեջ ոչինչ չի անում։
//
// Կարևոր. clip-ի ձախ/աջ եզրերը 0 են, որ ներքևի անկյունների կլորացումը ընկնի հենց քարտի եզրերին
// (նախկինում բացասական եզրերի պատճառով ներքևի անկյունները ուղիղ էին դառնում)։

const DURATION = 400;
/** Արագ սկիզբ, փափուկ ավարտ (easeOutCubic)։ */
const EASING = "cubic-bezier(0.33, 1, 0.68, 1)";
/** Նույնը՝ թվով, ոլորման ուղղման համար։ */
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

  // Բրաուզերին տրվում են պատրաստ անիմացիաներ՝ փակ տեսքից դեպի բաց տեսք, փակելիս՝ հետ (reverse)։
  // Քարտերի սեղմման CSS transition-ը (transform 0,26 վրկ) այստեղ խանգարում է։ `will-change` դիտավորյալ
  // չի դրվում. նրանից Android-ում կլորացված անկյունները դառնում են ատամնավոր։
  // Փակելիս սլաքը (`disclosure-chevron`) պտտվում է հենց սկզբում, ոչ թե անիմացիայի վերջում
  if (!open) details.dataset.closing = "";
  const options: KeyframeAnimationOptions = { duration: DURATION, easing: EASING, direction: open ? "normal" : "reverse", fill: "both" };
  const animations = boxes.map((box, index) => box.animate(
    [{ clipPath: `inset(0 0 ${cuts[index].toFixed(1)}px 0 round ${radii[index]})` }, { clipPath: `inset(0 0 0px 0 round ${radii[index]})` }],
    options,
  ));
  moving.forEach(({ element, shift }) => {
    element.style.transition = "none";
    animations.push(element.animate([{ transform: `translateY(${shift.toFixed(1)}px)` }, { transform: "none" }], options));
  });

  // Տեքստը հայտնվում է, երբ տեղն արդեն գրեթե բացված է, փակելիս՝ նախ մարում է. այդպես եզրը երբեք տառերը կիսով չի կտրում
  for (const part of details.children) {
    if (part.tagName !== "SUMMARY") animations.push(part.animate([{ opacity: 0 }, { opacity: 0, offset: 0.38 }, { opacity: 1 }], { ...options, easing: "linear" }));
  }

  // Ոլորման ուղղումը (միայն էջի վերջում փակելիս) անիմացիա չի ընդունում՝ կադրերով է
  let frame = 0;
  if (endY !== startY) {
    const start = performance.now();
    const step = (now: number) => {
      const t = clamp((now - start) / DURATION);
      window.scrollTo(0, endY + (startY - endY) * (open ? ease(t) : 1 - ease(t)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(frame);
    animations.forEach((animation) => animation.cancel());
    if (!open) details.open = false;
    delete details.dataset.closing;
    if (endY !== startY) window.scrollTo(0, endY);
    // Փակվելուց հետո կարճ տեքստը հայտնվում է սահուն, ոչ թե միանգամից
    if (!open) lead?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
    html.style.overflowAnchor = anchor;
    // transition-ը վերադառնում է հաջորդ կադրում, երբ transform-ի հեռացումն արդեն կիրառված է
    requestAnimationFrame(() => moving.forEach(({ element }) => { element.style.transition = ""; }));
    if (running.get(details) === finish) running.delete(details);
  };
  running.set(details, finish);
  animations[0].finished.then(finish, () => {});
}

/** React-ի summary onClick-ի համար։ */
export function onSummaryClick(event: { preventDefault(): void; currentTarget: Element }) {
  const details = event.currentTarget.parentElement;
  if (!(details instanceof HTMLDetailsElement)) return;
  event.preventDefault();
  toggleDetails(details);
}

// Ինչ է անում այս ֆայլը. բացվող տողերի (<details>) սահուն բացումն ու փակումը ամբողջ կայքում. կանչում են summary-ների onClick-ը։
