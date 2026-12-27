import { useSyncExternalStore } from "react";

/** «Նոր» նշանով բաժինները և մինչև որ օրն է նշանը (ներառյալ)։ Նոր բաժին ավելացնելիս՝ մեկ տող այստեղ։ */
export const NEW_SECTIONS: Record<string, string> = {
  "/church": "2027-01-31",
  "/liturgy": "2027-01-31",
  "/church/symbols": "2027-01-31",
};

const KEY = "library-new-seen"; // միայն այս սարքում, հաշվի հետ կապված չէ
const listeners = new Set<() => void>();
const seen = new Set<string>(); // պահեստը փակ լինելու դեպքում նշանը գոնե այս այցի ընթացքում կորում է
let loaded = false;

function load() {
  if (loaded) return;
  loaded = true;
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(stored)) for (const path of stored) if (typeof path === "string") seen.add(path);
  } catch { /* պահեստը փակ է կամ վնասված */ }
}

/** Որ «Նոր» բաժինների մեջ է այս էջը (`/church/rites`-ը `/church`-ի մեջ է)։ */
export const sectionsOf = (pathname: string) => Object.keys(NEW_SECTIONS).filter((path) => pathname === path || pathname.startsWith(`${path}/`));

const today = (now: Date) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

export function isNewSection(path: string, now = new Date()) {
  const until = NEW_SECTIONS[path];
  if (!until || today(now) > until) return false;
  load();
  return !seen.has(path);
}

/** Մարդը մտավ էջ. այդ բաժնի «Նոր»-ը այլևս չի երևում։ */
export function markSectionSeen(pathname: string) {
  const fresh = sectionsOf(pathname.replace(/\/+$/, "")).filter((path) => isNewSection(path));
  if (!fresh.length) return;
  for (const path of fresh) seen.add(path);
  if (seen.has("/church") && typeof document !== "undefined") delete document.documentElement.dataset.churchNew;
  try { localStorage.setItem(KEY, JSON.stringify([...seen])); } catch { /* պահեստը փակ է */ }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export const useIsNewSection = (path: string) => useSyncExternalStore(subscribe, () => isNewSection(path), () => false);

// Ինչ է անում այս ֆայլը. հիշում է՝ որ նոր բաժիններն է մարդը արդեն բացել. նշանը նկարում է components/new-badge.tsx-ը։
