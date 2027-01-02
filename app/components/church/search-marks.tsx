import { LoaderCircle } from "lucide-react";
import type { TextMark } from "../../utils/church-find-core";
import { rememberFind } from "../../utils/find-flash";

const markClass = "rounded-[4px] bg-[rgb(240_196_88/38%)] px-[2px] py-[1px] text-inherit shadow-[0_0_0_1px_rgb(240_196_88/16%)] [box-decoration-break:clone]";

/** Տեքստ՝ գտնված մասը ընդգծված (նույն ոճը, ինչ գլխավոր որոնման արդյունքներում)։ */
export function Marked({ text, mark }: { text: string; mark?: TextMark }) {
  return <MarkedAll text={text} marks={mark ? [mark] : []} />;
}

/** Տեքստ՝ մի քանի ընդգծված մասով (արմատով գտնվածներն էլ՝ «մոմից»-ի համար «մոմը»)։ */
export function MarkedAll({ text, marks }: { text: string; marks: TextMark[] }) {
  const sorted = [...marks].filter(([start, end]) => end > start).sort((left, right) => left[0] - right[0]);
  if (!sorted.length) return <>{text}</>;
  const parts: Array<string | { text: string }> = [];
  let at = 0;
  for (const [start, end] of sorted) {
    if (start < at) continue;
    parts.push(text.slice(at, start), { text: text.slice(start, end) });
    at = end;
  }
  parts.push(text.slice(at));
  return <>{parts.map((part, index) => typeof part === "string" ? part : <mark key={index} className={markClass}>{part.text}</mark>)}</>;
}

/** Հղման սեղմումից հետո բացված էջում գտնված բառը մի պահ վառվում է (utils/find-flash.ts)։ */
export function rememberHit(hit: { find?: string; href: string }) {
  if (hit.find) rememberFind(hit.find, hit.href.split("#")[0]);
}

/** Պտտվող նշան՝ «փնտրում ենք»։ */
export function Searching() {
  return (
    <p className="m-0 flex items-center gap-2 px-1 text-sm text-muted" role="status">
      <LoaderCircle aria-hidden="true" size={16} className="animate-search-spin text-gold" /> Փնտրում ենք…
    </p>
  );
}

// Ինչ է անում այս ֆայլը. Որոնման արդյունքում գտնված բառի ընդգծումը (Marked), «Փնտրում ենք…» նշանը և rememberHit-ը.
// կանչում են Կարգերի որոնման պատուհանը (search-results.tsx) և ընդհանուր որոնումը (components/search/)։
