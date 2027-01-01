/** Մոտակա ոլորվող ծնողը (մենյուի պատուհանը կամ ամբողջ էջը)։ */
function scrollerOf(element: Element): Element | null {
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent;
  }
  return document.scrollingElement;
}

/** Կատարում է փոփոխությունը և նույնքան ոլորում, որ տարրը մնա էկրանի նույն բարձրությանը։ */
export function keepInPlace(element: Element, change: () => void) {
  const before = element.getBoundingClientRect().top;
  change();
  const shift = element.getBoundingClientRect().top - before;
  const scroller = scrollerOf(element);
  if (shift && scroller) scroller.scrollTop += shift;
}

/*
 * Ինչ է անում այս ֆայլը. տառաչափը փոխելիս վերևի քարտերը մեծանում են, և սահիչը կփախչեր մատի տակից.
 * keepInPlace-ը ոլորումով պահում է այն տեղում։ Կանչում է components/settings-panel.tsx-ը։
 */
