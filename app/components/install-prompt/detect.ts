export const DISMISS_KEY = "library-install-dismissed-at";
const DISMISS_DAYS = 30;
export const SHOW_AFTER_MS = 12_000;
/** An address with ?install=1 (a link to share) shows the prompt at once. */
export const INSTALL_PARAM = "install";
/** Dispatched by the menu's "Add to home screen" item; opens the prompt even if it was dismissed. */
export const INSTALL_REQUEST_EVENT = "library:install";

export type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type TelegramWebApp = { initData?: string };

// "browser": the browser's own install dialog (Chrome, Edge, Samsung). "ios": Safari, which has no
// install API, so a one-line hint and an arrow to its Share button. "manual": other browsers.
// "open-safari": an iPhone app's own browser (Instagram, Facebook…), which cannot add to the home
// screen. In Telegram's Mini App nothing is offered.
export type Mode = "browser" | "ios" | "manual" | "open-safari";

export function recentlyDismissed() {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY) ?? 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function telegramWebApp() {
  return (window as Window & { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
}

/**
 * Opened as Telegram's Mini App. There the site can't be added to the home screen and links out
 * don't open reliably, so nothing about it is offered. Telegram's SDK loads a moment after the
 * page; until then its launch data in the address, or the flag root.tsx sets, gives it away.
 */
export function isTelegramMiniApp() {
  if (typeof window === "undefined") return false;
  return Boolean(telegramWebApp()?.initData) || document.documentElement.dataset.telegramContext === "true" || /tgWebApp/u.test(window.location.hash);
}

export function isInstalledApp() {
  return typeof window !== "undefined" && (
    window.matchMedia("(display-mode: standalone)").matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export function isAppleDevice() {
  return /iphone|ipad|ipod/iu.test(navigator.userAgent);
}

/** Instagram, Facebook, TikTok… open links in their own browser, which has no «Add to Home Screen». */
export function isInAppBrowser() {
  return /FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Snapchat|LinkedInApp|Twitter|GSA\//u.test(navigator.userAgent);
}

// Ինչ է անում այս ֆայլը. որոշում է, թե ինչ սարքում և բրաուզերում է բացված կայքը (Telegram Mini App, տեղադրված հավելված, iPhone, ներկառուցված բրաուզեր)
// և արդյոք ընթերցողը վերջերս փակել է «Ավելացնել էկրանին» պատուհանը։ Կանչում են install-prompt.tsx-ը և (նրա միջով) site-nav.tsx-ը։
