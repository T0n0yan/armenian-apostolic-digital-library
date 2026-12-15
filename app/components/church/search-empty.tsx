// Կարգերի որոնման պատուհանի «ոչինչ չգտանք» մասը. «Գուցե նկատի ունեիք…», հաճախ փնտրվող բառեր, հղումներ։
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ASK_URL } from "../../utils/questions";

type Props = { query: string; suggestion: string | null; chips: ReactNode; onPick: (value: string) => void; onClose: () => void };

export function SearchEmpty({ query, suggestion, chips, onPick, onClose }: Props) {
  return (
    <div className="grid gap-3">
      <p className="m-0 px-1 text-base leading-relaxed text-ink">Ոչինչ չգտանք «<strong>{query.trim()}</strong>»-ի համար։</p>
      {suggestion ? <SuggestLine suggestion={suggestion} onPick={onPick} /> : null}
      <p className="m-0 px-1 text-sm font-semibold text-muted">Փորձեք՝</p>
      {chips}
      <div className="grid gap-1 px-1">
        <Link className="inline-flex min-h-11 items-center font-semibold text-gold-bright" to="/church#sections" onClick={onClose}>Դիտել բոլոր բաժինները →</Link>
        <a className="inline-flex min-h-11 items-center font-semibold text-gold-bright" href={ASK_URL} target="_blank" rel="noreferrer">Հարցրեք մեզ Telegram-ով →</a>
      </div>
    </div>
  );
}

/** «Գուցե նկատի ունեիք՝ …»՝ սեղմելիս որոնում է ուղղված բառով։ */
export function SuggestLine({ suggestion, onPick }: { suggestion: string; onPick: (value: string) => void }) {
  return (
    <p className="m-0 px-1 text-base text-ink">
      Գուցե նկատի ունեիք՝{" "}
      <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-base font-bold text-gold-bright underline underline-offset-2" onClick={() => onPick(suggestion)}>{suggestion}</button>
    </p>
  );
}

// Ինչ է անում այս ֆայլը. Կարգերի որոնման դատարկ արդյունքի բլոկը և «Գուցե նկատի ունեիք» տողը. կանչում է church-search.tsx-ը։
