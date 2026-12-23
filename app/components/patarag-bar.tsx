import { History, ListOrdered, Pencil, Search, Settings } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

/** Էջն իջնելիս գոտին թաքնվում է (տեքստը չի ծածկում), բարձրանալիս կամ էջի սկզբում՝ երևում։ */
function useShownOnScrollUp() {
  const [shown, setShown] = useState(true);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      if (Math.abs(now - last) < 8) return;
      setShown(now < last || now < 80);
      last = now;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return shown;
}

const item = "flex min-h-12 min-w-0 flex-auto cursor-pointer flex-col items-center justify-center gap-0.5 rounded-button border-0 bg-transparent px-1 text-[0.7188rem] leading-tight font-semibold text-muted hover:text-ink";
const itemOn = "bg-[rgb(217_181_111/18%)] !text-gold-bright";

type Props = {
  onContents: () => void;
  onSearch: () => void;
  onLook: () => void;
  /** Միայն խմբագրին. խմբագրման ռեժիմ և փոփոխությունների պատմություն։ */
  editor?: { editing: boolean; onToggle: () => void; onHistory: () => void } | null;
};

/** Պատարագամատույցի ներքևի գործիքագոտին (նախկին աջ կողմի կլոր կոճակների փոխարեն, տիրոջ որոշում 2026-12-21)։ */
export function PataragBar({ onContents, onSearch, onLook, editor }: Props) {
  const shown = useShownOnScrollUp();
  const button = (label: string, icon: ReactNode, onClick: () => void, pressed?: boolean) => (
    <button type="button" className={`${item} ${pressed ? itemOn : ""}`} onClick={onClick} aria-pressed={pressed}>{icon}<span>{label}</span></button>
  );
  return (
    <nav aria-label="Պատարագամատույցի գործիքներ"
      className={`paper-sheet fixed right-[86px] bottom-[calc(var(--tg-inset-bottom,0px)+14px)] left-3 z-20 mx-auto flex max-w-[440px] gap-1 rounded-card p-1 shadow-lg transition-transform duration-300 motion-reduce:transition-none ${shown ? "" : "translate-y-[calc(100%+40px)]"}`}>
      {button("Մասերը", <ListOrdered aria-hidden="true" size={19} />, onContents)}
      {button("Որոնել", <Search aria-hidden="true" size={19} />, onSearch)}
      {button("Կարգավորումներ", <Settings aria-hidden="true" size={19} />, onLook)}
      {editor ? button("Խմբագրել", <Pencil aria-hidden="true" size={18} />, editor.onToggle, editor.editing) : null}
      {editor?.editing ? button("Պատմություն", <History aria-hidden="true" size={18} />, editor.onHistory) : null}
    </nav>
  );
}

// Ինչ է անում այս ֆայլը. Պատարագամատույցի (/liturgy) ներքևի գործիքագոտին՝ Մասերը, Որոնել, Կարգավորումներ, խմբագրին՝ Խմբագրել և Պատմություն։
// Կանչում է app/routes/patarag.tsx-ը։
