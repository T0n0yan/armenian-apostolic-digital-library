/** Թաքնված մասը մնում է էջում. գտնում են Google-ը և բրաուզերի որոնումը, որն ինքը կանչում է `beforematch`։ */
export const untilFound = (on: boolean) => (on ? { hidden: true, ref: mark } : {});
/** React-ը `until-found` արժեքը դարձնում է սովորական `hidden`, դրա համար դնում ենք ինքներս։ */
const mark = (node: HTMLElement | null) => { node?.setAttribute("hidden", "until-found"); };

/** Տարրը փակ տողերի կամ թաքնված բաժնի մեջ է. բացել բոլորը, որ այն երևա։ */
export function openAround(target: Element | null | undefined) {
  for (let fold = target?.closest("details:not([open])"); fold; fold = fold.parentElement?.closest("details:not([open])")) (fold as HTMLDetailsElement).open = true;
  target?.closest("[hidden]")?.dispatchEvent(new Event("beforematch", { bubbles: true }));
}

// Ինչ է անում այս ֆայլը. թաքցնում և բացում է էջի մասերը այնպես, որ որոնումը դրանք գտնի. կանչում են church-v3-ի էջերը և find-flash.ts-ը։
