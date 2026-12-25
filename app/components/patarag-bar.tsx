import { ALargeSmall, History, ListOrdered, Pencil, Search } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import "./patarag.css";
import "./water-glass.css";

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
  const button = (label: string, icon: ReactNode, onClick: () => void, extra: { full?: string; pressed?: boolean } = {}) => (
    <button type="button" onClick={onClick} aria-label={extra.full} title={extra.full} aria-pressed={extra.pressed}>{icon}<span>{label}</span></button>
  );
  return (
    <nav className="patarag-bar water-glass" aria-label="Պատարագամատույցի գործիքներ" data-hidden={shown ? undefined : ""} data-editor={editor ? "" : undefined}>
      {button("Մասերը", <ListOrdered aria-hidden="true" size={18} />, onContents)}
      {button("Որոնել", <Search aria-hidden="true" size={18} />, onSearch)}
      {button("Տեսքը", <ALargeSmall aria-hidden="true" size={21} />, onLook, { full: "Տեսքը. լեզու, տառաչափ, էկրան" })}
      {editor ? button("Խմբագրել", <Pencil aria-hidden="true" size={17} />, editor.onToggle, { full: "Խմբագրել", pressed: editor.editing }) : null}
      {editor?.editing ? button("Պատմություն", <History aria-hidden="true" size={18} />, editor.onHistory, { full: "Փոփոխությունների պատմություն" }) : null}
    </nav>
  );
}

// Ինչ է անում այս ֆայլը. Պատարագամատույցի (/liturgy) ներքևի գործիքագոտին՝ Մասերը, Որոնել, Տեսքը, խմբագրին՝ Խմբագրել և Պատմություն։
// Ձևը՝ patarag.css, ապակին՝ water-glass.css։ Կանչում է app/routes/patarag.tsx-ը։
