// Ցերեկ կամ գիշեր միայն եկեղեցու 3D պատուհանում. կայքի թեման չի փոխվում (տիրոջ խնդրանք, 2026-12-27)։
import { useState, useSyncExternalStore } from "react";

function watchTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
const siteIsDark = () => document.documentElement.dataset.theme === "dark";

/**
 * Սկզբում պատուհանը կայքի թեմայով է։ `own`՝ ընթերցողն այստեղ ուրիշ լույս է ընտրել, քան կայքինն է։
 * Կայքի թեման փոխելիս ընտրությունը մոռացվում է, և պատուհանը նորից կայքի թեմայով է։
 */
export function useStageMood() {
  const site = useSyncExternalStore(watchTheme, siteIsDark, () => false);
  const [choice, setChoice] = useState<{ site: boolean; night: boolean } | null>(null);
  const night = choice?.site === site ? choice.night : site;
  return { night, own: night !== site, turn: () => setChoice({ site, night: !night }) };
}

// Ինչ է անում այս ֆայլը. հիշում է եկեղեցու պատուհանի ցերեկը կամ գիշերը. կանչում է guide-stage.tsx-ը։
