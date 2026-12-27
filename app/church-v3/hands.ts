const HANDS = ["wheel", "touchmove", "keydown"] as const;

/** Էջն ինքն է ոլորում (սեղմած մասին գնալիս). լողացող վերևի տողը այդ պահին չի երևում (head.tsx)։ */
export const holdHead = () => { document.documentElement.dataset.jump = ""; };
export const freeHead = () => { delete document.documentElement.dataset.jump; };

/** Մարդն ինքը սկսեց ոլորել. վերադարձնում է լսելը դադարեցնողը։ */
export function onHands(act: () => void) {
  for (const name of HANDS) window.addEventListener(name, act, { passive: true });
  return () => { for (const name of HANDS) window.removeEventListener(name, act); };
}

// Ինչ է անում այս ֆայլը. տարբերում է մարդու ոլորելը էջի սեփական ոլորելուց. կանչում են columns.tsx-ը և use-tabs.ts-ը։
