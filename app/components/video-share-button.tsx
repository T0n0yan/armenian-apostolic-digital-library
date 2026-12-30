import { Check, Clock, Play, Share2 } from "lucide-react";
import { useState } from "react";

import { clockTime, momentPath, type VideoQuestion } from "../utils/video-moments";
import { BottomSheet } from "./bottom-sheet";
import { shareLink, useCopied } from "./share-button";

const row = "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-button border border-edge bg-subtle px-3 py-2 text-left text-[0.875rem] leading-snug text-ink";
const badge = "inline-flex min-w-[3.6em] shrink-0 items-center justify-center rounded-chip border border-[rgb(217_181_111/35%)] bg-[rgb(217_181_111/12%)] px-1.5 text-[0.8125rem] leading-[1.7] font-bold text-gold-bright tabular-nums";

/**
 * Տեսանյութի «Կիսվել»-ը. ամբողջ տեսանյութը, հենց այս պահից (երբ արդեն դիտել են) կամ հարցերից մեկից։
 * Եթե ընտրելու բան չկա (հարցեր չունի և դեռ չի նվագարկվել), միանգամից կիսվում է ամբողջը։
 */
export function VideoShareButton({ path, questions, className }: { path: string; questions: VideoQuestion[]; className: string }) {
  const [copied, markCopied] = useCopied();
  const [open, setOpen] = useState(false);
  const [moment, setMoment] = useState(0);

  const share = async (seconds: number) => {
    setOpen(false);
    if (await shareLink(`${window.location.origin}${momentPath(path, seconds)}`) === "copied") markCopied();
  };
  const start = () => {
    const now = Math.floor(document.querySelector<HTMLVideoElement>("main article video")?.currentTime ?? 0);
    if (!questions.length && now < 1) { void share(0); return; }
    setMoment(now);
    setOpen(true);
  };

  return (
    <>
      <button className={`cursor-pointer ${className}`} type="button" onClick={start} aria-label={copied ? "Հղումը պատճենված է" : "Կիսվել տեսանյութով"}>
        {copied ? <Check aria-hidden="true" size={20} strokeWidth={2} /> : <Share2 aria-hidden="true" size={20} strokeWidth={1.9} />}
        <span>{copied ? "Պատճենվեց" : "Կիսվել"}</span>
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} label="Կիսվել տեսանյութով" className="gap-2.5 p-4" swipeToClose>
        <strong className="text-center font-noto text-[1rem] text-ink" data-sheet-drag>Կիսվել տեսանյութով</strong>
        <button className={`${row} font-semibold`} type="button" onClick={() => void share(0)}>
          <Play className="shrink-0 text-gold-bright" aria-hidden="true" size={18} /> Ամբողջ տեսանյութը
        </button>
        {moment >= 1 ? (
          <button className={`${row} font-semibold`} type="button" onClick={() => void share(moment)}>
            <Clock className="shrink-0 text-gold-bright" aria-hidden="true" size={18} /> <span className="flex-1">Այս պահից</span> <span className={badge}>{clockTime(moment)}</span>
          </button>
        ) : null}
        {questions.length ? (
          <>
            <p className="m-0 mt-1 text-[0.8125rem] font-semibold text-muted">Կամ այս հարցից</p>
            <ul className="m-0 grid list-none gap-2 p-0">
              {questions.map((question) => (
                <li key={question.seconds}>
                  <button className={row} type="button" onClick={() => void share(question.seconds)}>
                    <span className={badge}>{question.time}</span> <span className="line-clamp-2 min-w-0 flex-1">{question.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </BottomSheet>
    </>
  );
}

// Ինչ է անում այս ֆայլը. տեսանյութի էջի «Կիսվել» կոճակը և ընտրության պատուհանը։ Կանչում է material.tsx-ը։
