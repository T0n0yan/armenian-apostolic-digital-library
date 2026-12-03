import {
  normalizeTextSizePreference,
  normalizeThemePreference,
  resolveTheme,
  TEXT_SIZE_STORAGE_KEY,
  THEME_COLORS,
  THEME_STORAGE_KEY,
  type TextSizePreference,
  type ThemePreference,
  uiScale,
} from "../../shared/theme";

export { THEME_STORAGE_KEY, TEXT_SIZE_DEFAULT, TEXT_SIZE_MAX, TEXT_SIZE_MIN, TEXT_SIZE_STORAGE_KEY, type TextSizePreference, type ThemePreference } from "../../shared/theme";

type TelegramChrome = {
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
};

function readSunPlaceSafely() {
  try {
    const place = JSON.parse(window.localStorage.getItem("library-sun-place") ?? "null") as { latitude?: number; longitude?: number } | null;
    return place && typeof place.latitude === "number" && typeof place.longitude === "number" ? { latitude: place.latitude, longitude: place.longitude } : null;
  } catch {
    return null;
  }
}

function readStorage(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // The preference still applies for the current session.
  }
}

export function readStoredThemePreference(): ThemePreference {
  return normalizeThemePreference(readStorage(THEME_STORAGE_KEY));
}

export function readStoredTextSize(): TextSizePreference {
  return normalizeTextSizePreference(readStorage(TEXT_SIZE_STORAGE_KEY));
}

/**
 * Կոճակների գույնի անցումները (hover-ի համար են) թեման փոխելիս չեն սահում, այլ ավարտվում են անմիջապես։
 * Ոճերը հաշվվում են հենց հիմա (մեկ անգամ, միևնույն է պետք էր), ու ստեղծված անցումները փակվում են։
 * Շարժման անցումները (ընտրված կոճակի սահելը) մնում են։
 */
function finishColorTransitions() {
  if (typeof CSSTransition === "undefined" || typeof document.getAnimations !== "function") return;
  void getComputedStyle(document.documentElement).color;
  for (const animation of document.getAnimations()) {
    if (animation instanceof CSSTransition && !/^(transform|translate|scale|rotate|opacity)$/u.test(animation.transitionProperty)) animation.finish();
  }
}

export function applyThemePreference(preference: ThemePreference) {
  const root = window.document.documentElement;
  const telegramTheme = root.dataset.telegramContext === "true" &&
      (root.dataset.telegramTheme === "light" || root.dataset.telegramTheme === "dark")
    ? root.dataset.telegramTheme
    : null;
  const resolved = resolveTheme(
    preference,
    window.matchMedia("(prefers-color-scheme: dark)").matches,
    telegramTheme,
    readSunPlaceSafely(),
  );
  root.dataset.themePreference = preference;
  // Գույները փոխվում են միանգամից, մեկ անգամ (ինչպես մյուս կայքերում)։ Առաջ View Transition-ով
  // երկու ամբողջական էկրանի նկար էր խառնվում 0,42 վրկ-ում, և ամբողջ էջի ոճերը երկու անգամ էին
  // հաշվվում. հեռախոսում թեմայի փոխումը մինչև 1 վրկ կախվում էր (2026-11-25)։
  if (root.dataset.theme !== resolved) {
    root.dataset.theme = resolved;
    finishColorTransitions();
  }
  const color = THEME_COLORS[resolved];
  window.document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  // Match Telegram's own header and background to the page so the Mini App has no mismatched band.
  const webApp = (window as Window & { Telegram?: { WebApp?: TelegramChrome } }).Telegram?.WebApp;
  if (root.dataset.telegramContext === "true" && webApp) {
    try {
      webApp.setHeaderColor?.(color);
      webApp.setBackgroundColor?.(color);
      webApp.setBottomBarColor?.(color);
    } catch {
      // Older Telegram clients lack these methods.
    }
  }
}

export function applyTextSize(size: TextSizePreference) {
  const root = window.document.documentElement;
  root.style.setProperty("--reading-size", `${size}px`);
  // Ընթերցանության տեքստը px-ով է, ուստի UI-ի մասշտաբը նրան կրկնակի չի մեծացնում
  root.style.setProperty("--ui-scale", String(uiScale(size)));
}
