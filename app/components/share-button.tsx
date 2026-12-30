import { Check, Share2 } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";

import type { StorySource } from "./story-editor";

// Նկարի խմբագիրը բեռնվում է միայն «Նկարով» ընտրելիս։
const StoryEditor = lazy(() => import("./story-editor").then((module) => ({ default: module.StoryEditor })));

type ShareButtonProps = {
  /** This page in the library: what readers share and copy. */
  /** Ֆունկցիա՝ երբ հղումը պետք է կազմվի հենց սեղմելու պահին (եկեղեցու ցերեկային կամ գիշերային քարտը)։ */
  pageUrl: string | (() => string);
  className: string;
  /** Shows a short "Կիսվել" label under the icon (material page toolbar). */
  label?: boolean;
  /** Տեքստ ունեցող նյութը (աղոթք, սաղմոս, համար) կարելի է կիսվել նաև նկարով (story)։ */
  story?: StorySource | null;
  /** Հղումը ուղարկվում է ճիշտ այնպես, ինչպես տրված է (#բլոկ, ?item=), որ ստացողը բացի հենց այդ մասը։ */
  exact?: boolean;
  /** Հղմանն ավելանում է էջի հիմա բացված մասը (հասցեի #-ը)։ */
  here?: boolean;
};

/** Պատճենում է տեքստը։ true՝ միայն երբ իսկապես պատճենվեց։ */
export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    // Older WebViews: fall back to a hidden selection.
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch { /* Nothing more to try. */ }
    field.remove();
    return copied;
  }
}

let sheetOpen = false;

/**
 * Opens the phone's share sheet; false only when the browser has none. A tap while the sheet is
 * open, or closing it without sending, counts as handled, so nothing is copied instead.
 */
export async function systemShare(data: ShareData) {
  if (sheetOpen) return true;
  if (!navigator.share || (navigator.canShare && !navigator.canShare(data))) return false;
  sheetOpen = true;
  try {
    await navigator.share(data);
  } catch {
    // Cancelled, or the sheet refused: nothing more to do.
  } finally {
    sheetOpen = false;
  }
  return true;
}

/**
 * Shares only the short link (/psalms/22/6): what the page is about shows in the link's preview
 * card, the same in Telegram and WhatsApp. Everywhere, the Mini App included, through the phone's
 * own share sheet, as in Chrome; where there is none (a desktop browser, some Android WebViews) the
 * link is copied.
 */
export async function shareLink(url: string) {
  if (await systemShare({ url })) return "shared" as const;
  return await copyLink(url) ? "copied" as const : "failed" as const;
}

/** Պատճենում է հղումը։ Եթե չստացվեց, ցույց է տալիս այն, որ ընթերցողը ինքը պատճենի։ */
export async function copyLink(url: string) {
  if (await copyText(url)) return true;
  window.prompt("Չհաջողվեց պատճենել։ Պատճենեք հղումը այստեղից.", url);
  return false;
}

export function useCopied() {
  const [copied, setCopied] = useState(false);
  const resetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (resetRef.current) clearTimeout(resetRef.current); }, []);
  const markCopied = useCallback(() => {
    setCopied(true);
    if (resetRef.current) clearTimeout(resetRef.current);
    resetRef.current = setTimeout(() => setCopied(false), 1_800);
  }, []);
  return [copied, markCopied] as const;
}

/** The page's address without search/marking parameters, absolute. */
function siteUrl(pageUrl: string, exact = false) {
  const address = new URL(pageUrl, window.location.origin);
  if (exact) return address.toString();
  address.search = "";
  address.hash = "";
  return address.toString();
}

/**
 * Shares the site's own page, in a browser and in the Mini App alike, so whoever receives it reads
 * on and needs no Telegram: the phone's share sheet when there is one (Android Quick Share, iOS
 * share sheet), otherwise the link is copied.
 */
export function ShareButton({ pageUrl, className, label = false, story = null, exact = false, here = false }: ShareButtonProps) {
  const [copied, markCopied] = useCopied();
  const [editing, setEditing] = useState(false);

  const share = useCallback(async () => {
    const url = typeof pageUrl === "function" ? pageUrl() : pageUrl;
    if (await shareLink(siteUrl(here ? `${url}${window.location.hash}` : url, exact)) === "copied") markCopied();
  }, [exact, here, markCopied, pageUrl]);

  // Նկարի պատուհանից հղումը միանգամից պատճենվում է (առանց հեռախոսի «Կիսվել» պատուհանի), և նկարը փակվում է։
  const copy = useCallback(async () => {
    const url = typeof pageUrl === "function" ? pageUrl() : pageUrl;
    if (await copyLink(siteUrl(url, exact))) markCopied();
  }, [exact, markCopied, pageUrl]);

  return (
    <>
      {/* Տեքստ ունեցող նյութը միանգամից բացում է նկարը. հղումով կիսվելը՝ նրա միջից։ */}
      <button className={`cursor-pointer ${className}`} type="button" onClick={story ? () => setEditing(true) : share} aria-label={copied ? "Հղումը պատճենված է" : "Կիսվել նյութով"} title={copied ? "Հղումը պատճենվեց" : "Կիսվել"}>
        {copied ? <Check aria-hidden="true" size={label ? 20 : 17} strokeWidth={2} /> : <Share2 aria-hidden="true" size={label ? 20 : 17} strokeWidth={1.9} />}
        {label ? <span>{copied ? "Պատճենվեց" : "Կիսվել"}</span> : null}
      </button>
      {story && editing ? (
        <Suspense fallback={null}>
          <StoryEditor source={story} onClose={() => setEditing(false)} onLink={() => void copy()} />
        </Suspense>
      ) : null}
    </>
  );
}

// Ինչ է անում այս ֆայլը. «Կիսվել» կոճակը (հղման պատճենում կամ համակարգի կիսվելու պատուհան, տողի պատկեր)։
// Կանչում են սրբավայրի քարտը (places-map), place.tsx-ը, verse.tsx-ը, material-action-sheet-ը և Կարգերի բլոկները (exact՝ #խարսխով)։
