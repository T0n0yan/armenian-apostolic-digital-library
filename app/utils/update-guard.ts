import { useEffect } from "react";

/** Էջն այս այցի մեջ արդեն մեկ անգամ վերաբեռնվել է թարմացման պատճառով (որ անվերջ չվերաբեռնվի)։ */
const RELOADED_KEY = "library-reloaded-for-update";

/**
 * <head>-ի script, որը պետք է դրվի ոճերի հղումներից առաջ։ Տեղադրման վայրկյաններին HTML-ը կարող է գալ նոր
 * տարբերակից, իսկ ոճերի ֆայլը՝ հին սերվերից (404)։ Այդ դեպքում էջը թաքնվում է և ոճը նորից է խնդրվում
 * (մինչև 5 անգամ, մոտ 8 վայրկյան), որ մարդը «մերկ» էջ չտեսնի։ Չստացվեց՝ էջը ցույց է տրվում ինչպես կա։
 */
export const STYLE_GUARD_SCRIPT = `(() => {
  const root = document.documentElement;
  let waiting = 0;
  const done = () => { waiting -= 1; if (waiting <= 0) root.style.removeProperty("visibility"); };
  const retry = (href, after, step) => setTimeout(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.dataset.retry = "";
    link.href = href + "?retry=" + step;
    link.onload = done;
    link.onerror = () => { link.remove(); if (step < 5) retry(href, after, step + 1); else done(); };
    after.after(link);
  }, 500 * step);
  addEventListener("error", (event) => {
    const link = event.target;
    if (!(link instanceof HTMLLinkElement) || link.rel !== "stylesheet" || "retry" in link.dataset) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !url.pathname.startsWith("/assets/")) return;
    waiting += 1;
    root.style.visibility = "hidden";
    retry(url.origin + url.pathname, link, 1);
  }, true);
})();`;

/** Թարմացումից հետո բաց մնացած էջը կարող է խնդրել script, որն այլևս չկա. մեկ անգամ վերաբեռնում ենք, որ չփչանա։ */
export function useReloadAfterDeploy() {
  useEffect(() => {
    const reload = () => {
      try { if (sessionStorage.getItem(RELOADED_KEY) === "1") return; sessionStorage.setItem(RELOADED_KEY, "1"); } catch { /* reload anyway */ }
      window.location.reload();
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const message = String((event.reason as { message?: string } | null)?.message ?? event.reason ?? "");
      if (/dynamically imported module|Importing a module script failed|error loading dynamically imported module|Failed to fetch/iu.test(message) && /module|import/iu.test(message)) reload();
    };
    window.addEventListener("vite:preloadError", reload);
    window.addEventListener("unhandledrejection", onRejection);
    const clear = window.setTimeout(() => { try { sessionStorage.removeItem(RELOADED_KEY); } catch { /* ignore */ } }, 10_000);
    return () => { window.removeEventListener("vite:preloadError", reload); window.removeEventListener("unhandledrejection", onRejection); window.clearTimeout(clear); };
  }, []);
}

// Ինչ է անում այս ֆայլը. պահում է էջը կայքի թարմացման պահին՝ ոճերը նորից է խնդրում (STYLE_GUARD_SCRIPT) և մեկ անգամ
// վերաբեռնում է, եթե script-ը չկա (useReloadAfterDeploy)։ Երկուսն էլ կանչում է app/root.tsx-ը։
