type Opener = (query: string) => void;
let opener: Opener | null = null;

/** Որոնման պատուհանը գրանցվում է այստեղ, երբ պատրաստ է (search-window.tsx)։ */
export function setSearchOpener(next: Opener | null) { opener = next; }

/** Բացում է որոնման պատուհանը ընթացիկ էջի վրա. false՝ պատուհան չկա կամ արդեն /search էջում ենք, պետք է անցնել հղումով։ */
export function openSearch(query = "") {
  if (!opener || window.location.pathname === "/search") return false;
  opener(query);
  return true;
}

/** Արդյունքների մասը՝ նախապես, երբ մատը դիպել է որոնման կոճակին։ */
export const loadSearchBody = () => import("./search-body");
export const warmSearchBody = () => void loadSearchBody().catch(() => undefined);

// Ինչ է անում այս ֆայլը. որոնման պատուհանը բացելու ընդհանուր տեղը. կանչում են search-link.tsx-ը և search-suggestions.tsx-ը։
