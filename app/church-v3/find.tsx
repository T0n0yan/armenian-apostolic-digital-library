import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { loadChurchIndex } from "../components/church/search-hooks";
import { useSearchResults } from "../components/church/search-results";
import "./find.css";

/** Որոնման դաշտը՝ էջի մեջ, արդյունքները բացվում են հենց տակը։ `onClose`՝ դաշտը վերևի տողինն է և փակվում է։ */
export function FindField({ onClose }: { onClose?: () => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(Boolean(onClose));
  /** Որքան տեղ կա արդյունքներին (px)։ */
  const [room, setRoom] = useState(400);
  /** Արդյունքները բացել դաշտից վերև (սլայդերում դաշտը էկրանի ներքևում է)։ */
  const [up, setUp] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const close = () => { setOpen(false); setQuery(""); input.current?.blur(); onClose?.(); };
  const pick = (value: string) => { setQuery(value); input.current?.focus(); };
  const show = () => {
    loadChurchIndex().catch(() => null);
    if (box.current) {
      const { top, bottom } = box.current.getBoundingClientRect();
      const head = box.current.closest(".v3-front")?.querySelector(".v3-head")?.getBoundingClientRect().bottom ?? 0; // «Գրադարան» կոճակը չփակել
      const [above, below] = [top - head - 16, window.innerHeight - bottom - 28];
      setUp(above > below);
      setRoom(Math.max(above, below));
    }
    setOpen(true);
  };
  const { field, list } = useSearchResults(query, pick, close);
  const inHead = Boolean(onClose);
  useEffect(() => { if (inHead) input.current?.focus({ preventScroll: true }); }, [inHead]);

  return <div className="v3-find" ref={box} data-open={open || undefined} data-up={up || undefined} data-free onKeyDown={(event) => { if (event.key === "Escape" && open) { event.stopPropagation(); close(); } }}>
    {open ? <button type="button" className="v3-find-shade" aria-label="Փակել որոնումը" tabIndex={-1} onClick={close} /> : null}
    <form role="search" className="search-field" onSubmit={(event) => event.preventDefault()}>
      <Search aria-hidden="true" size={18} className="shrink-0 text-gold-bright" />
      <input ref={input} type="search" enterKeyHint="search" aria-label="Փնտրել կարգերում և վարքերում" autoComplete="off" autoCorrect="off" spellCheck={false} {...field}
        value={query} onFocus={show} onChange={(event) => { setQuery(event.target.value); if (!open) show(); }} placeholder="Օրինակ՝ ինչ հագնել եկեղեցի" />
      {query || inHead ? <button type="button" className="v3-find-clear" onClick={() => (query ? pick("") : close())} aria-label={query ? "Մաքրել" : "Փակել որոնումը"}><X aria-hidden="true" size={17} /></button> : null}
    </form>
    {open ? <div className="v3-find-panel paper-sheet" style={{ maxHeight: `max(12rem, ${room}px)` }} aria-live="polite">
      {list}
      {query.trim() ? <Link className="v3-link-row" to={`/search?q=${encodeURIComponent(query.trim())}`} onClick={close}>Փնտրել ամբողջ կայքում →</Link> : null}
    </div> : null}
  </div>;
}

/** Հեռախոսի դաշտը՝ ապակու մեջ, կոճակների տակ։ Սեղմելիս բացվում է որոնումը ամբողջ էկրանով (ստեղնաշարի հետ դա է հարմար)։ */
export function FindButton({ onClick }: { onClick: () => void }) {
  return <button type="button" className="v3-find-button" onClick={onClick}><Search aria-hidden="true" size={18} /><span>Ի՞նչ եք փնտրում</span></button>;
}

// Ինչ է անում այս ֆայլը. նոր դիզայնի որոնման դաշտը (սլայդերի ապակու մեջ և վերևի տողում). ուղեղը՝ components/church/search-results.tsx։
