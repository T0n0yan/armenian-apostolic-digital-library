/** Ոլորելու կադրերից որոշում է՝ դանդաղե՞լ է. `rest`՝ նույն սարքի կադրերը կանգնած վիճակում (խնայողության ռեժիմում դրանք էլ են նոսր)։
    null՝ քիչ տվյալ է կամ եղել է մեկ երկար կանգ (էջի բեռնում), որը ապակու պատճառով չէ։ */
export function isSlow(moving: number[], rest: number[]): boolean | null {
  if (moving.length < 40 || rest.length < 8 || Math.max(...moving) > 400) return null;
  const usual = [...rest].sort((a, b) => a - b)[rest.length >> 1];
  return moving.filter((time) => time > usual * 1.6).length / moving.length > 0.3;
}

// Ինչ է անում այս ֆայլը. ասում է՝ էջը ոլորելիս կտրտվո՞ւմ է. կանչում է components/use-glass-guard.ts-ը։
