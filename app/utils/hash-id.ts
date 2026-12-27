/** Հասցեի #մասը՝ կարդացվող տեսքով. վնասված հղումը (օր.՝ «#%») էջը չի կոտրում, պարզապես ոչինչ չի գտնվում։ */
export function hashId(hash: string) {
  const raw = hash.replace(/^#/u, "");
  try { return decodeURIComponent(raw); } catch { return raw; }
}

// Ինչ է անում այս ֆայլը. կարդում է հասցեի #մասը առանց սխալի. կանչում են app/church-v3-ի էջերը, situation-steps.tsx-ը, find-flash.ts-ը։
