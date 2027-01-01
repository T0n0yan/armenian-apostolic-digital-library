import { Search, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { SearchLink } from "../components/search/search-link";
import { ExpandingSearch } from "../components/page-layout";
import { useFindBox, type Find, type FindBox, type FindPlace } from "./use-find";
import "./find.css";

/** Դաշտի պարունակությունը՝ նույնը բոլոր տեղերում։ X-ը նախ մաքրում է, հետո փակում։ */
export function FindForm({ box }: { box: FindBox }) {
  const { query, setQuery, input, field, on } = box;
  return <form role="search" className="v3-field" onSubmit={(event) => event.preventDefault()}>
    <Search aria-hidden="true" size={18} className="shrink-0 text-gold-bright" />
    <input ref={input} type="search" enterKeyHint="search" aria-label="Փնտրել կարգերում և վարքերում" autoComplete="off" autoCorrect="off" spellCheck={false} {...field}
      value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Օրինակ՝ ինչ հագնել եկեղեցի" />
    {on ? <button type="button" className="v3-find-clear" onClick={(event) => (query ? box.pick("") : box.close(event.detail === 0))} aria-label={query ? "Մաքրել" : "Փակել որոնումը"}><X aria-hidden="true" size={17} /></button> : null}
  </form>;
}

/** Արդյունքները և ելքը դեպի ամբողջ կայքի որոնումը։ */
export function FindList({ box: { query, list, close } }: { box: FindBox }) {
  return <>{list}{query.trim() ? <SearchLink className="v3-link-row" query={query.trim()} onClick={() => close()}>Փնտրել ամբողջ կայքում →</SearchLink> : null}</>;
}

export const FindShade = ({ close }: { close: () => void }) => <button type="button" className="v3-find-shade" aria-label="Փակել որոնումը" tabIndex={-1} onClick={() => close()} />;

/** Վերևի տողի որոնումը. կայքի ընդհանուր կլոր կոճակը, որը երկարում է և դառնում դաշտ, հետո տակը բացվում են արդյունքները։ */
export function HeadFind({ find, place }: { find: Find; place: FindPlace }) {
  const on = find.at === place;
  const [used, setUsed] = useState(false); // դաշտը ստեղծվում է առաջին բացելիս
  if (on && !used) setUsed(true);
  const show = () => find.show(place);
  return <>
    {on ? <FindShade close={find.close} /> : null}
    <ExpandingSearch open={on} onOpen={show} label="Փնտրել կարգերում և վարքերում">{on || used ? <HeadBox key={find.turn} find={find} place={place} /> : null}</ExpandingSearch>
    {place === "head" ? <button type="button" className="v3-hint" onClick={show} tabIndex={-1} aria-hidden="true"><span className="v3-tuck"><span>Որոնել</span></span></button> : null}
  </>;
}

function HeadBox({ find, place }: { find: Find; place: FindPlace }) {
  const box = useFindBox(find, place);
  return <div className="v3-head-find" onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); box.close(true); } }}>
    <FindForm box={box} />
    {box.on ? <div className="v3-find-panel" aria-live="polite"><FindList box={box} /></div> : null}
  </div>;
}

/** Սլայդի դաշտը՝ ապակու մեջ. սեղմելիս հենց արկղն է դառնում որոնում (find-sheet.tsx)։ */
export function FindButton({ onClick }: { onClick: () => void }) {
  return <button type="button" className="v3-find-button" data-free onClick={onClick}><Search aria-hidden="true" size={18} /><span>Ի՞նչ եք փնտրում</span></button>;
}

// Ինչ է անում այս ֆայլը. որոնման դաշտերը (սլայդի ապակու մեջ և վերևի տողում). վիճակը՝ use-find.ts, արդյունքները՝ components/church/search-results.tsx։
