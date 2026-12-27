// Մեկ անգամ բացված էջը երկրորդ անգամ միանգամից է երևում, առանց «նորից նկարվելու»։
import { useEffect, useLayoutEffect } from "react";
import { useLocation } from "react-router";

import "../revisit.css";

const seen = new Set<string>();
const useSafeLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Արդեն տեսած էջ վերադառնալիս առաջին բացման շարժումները չեն կրկնվում, պատրաստ նկարները միանգամից են երևում։ */
export function useRevisit() {
  const { pathname } = useLocation();
  useSafeLayoutEffect(() => {
    const root = document.documentElement;
    if (!seen.has(pathname)) {
      seen.add(pathname);
      delete root.dataset.revisit;
      return;
    }
    root.dataset.revisit = "";
    for (const image of document.querySelectorAll<HTMLImageElement>(".reveal-img:not([data-loaded])")) if (image.complete && image.naturalWidth) image.setAttribute("data-loaded", "");
  }, [pathname]);
}

type Manifest = { routes: Record<string, { module?: string; imports?: string[]; css?: string[] } | undefined> };
/** Գլխավոր բաժինների ծրագիրը (JS, CSS). Cloudflare-ում այս ֆայլերը հարցումների սահմանից չեն հաշվվում։ */
const MAIN_ROUTES = ["routes/home", "section", "section-item", "routes/material", "routes/places", "routes/search", "routes/saved", "routes/church-v3", "routes/patarag"];

/** Առաջին այցի ազատ պահին բերում է գլխավոր բաժինների ֆայլերը, որ առաջին անգամ էլ միանգամից բացվեն։ */
export function useWarmRoutes() {
  useEffect(() => {
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const warm = () => {
      const routes = (window as Window & { __reactRouterManifest?: Manifest }).__reactRouterManifest?.routes ?? {};
      const files = new Set(MAIN_ROUTES.flatMap((id) => [routes[id]?.module, ...(routes[id]?.imports ?? []), ...(routes[id]?.css ?? [])]));
      for (const href of files) {
        if (!href || document.head.querySelector(`link[href="${CSS.escape(href)}"]`)) continue;
        document.head.appendChild(Object.assign(document.createElement("link"), { rel: "prefetch", as: href.endsWith(".css") ? "style" : "script", href }));
      }
    };
    // Էջի սեփական նկարներից ու տառատեսակներից հետո, որ առաջին բացումը չդանդաղի
    const timer = window.setTimeout(() => ("requestIdleCallback" in window ? window.requestIdleCallback(warm, { timeout: 4000 }) : warm()), 3000);
    return () => window.clearTimeout(timer);
  }, []);
}

// Ինչ է անում այս ֆայլը. էջից էջ անցնելիս ավելորդ շարժումներն ու սպասումը հանում է. կանչում է components/navigation-progress.tsx-ը (ամեն էջում)։
