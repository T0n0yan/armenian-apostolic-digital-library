// Առաջին անգամվա չորս հուշումը. «?» կոճակով բացվում է նորից։
import { Hand, MousePointerClick, Move, Plus } from "lucide-react";
import { useState } from "react";
import { Dialog } from "./bits";
import { store } from "./store";

const PAGES = [
  { icon: Plus, title: "Ավելացրու մաս", text: "Սեղմիր «Ավելացնել» և ընտրիր, օրինակ, պատեր կամ տանիք։ Մասն ինքն է գտնում իր տեղը։" },
  { icon: MousePointerClick, title: "Սեղմիր մասի վրա", text: "Մասը կընտրվի։ Կբացվեն նրա չափերը, գույնը և «Ջնջել» կոճակը։" },
  { icon: Move, title: "Քաշիր ու ձգիր", text: "Ընտրված մասը քաշիր մատով՝ տեղը փոխելու համար։ Կլոր կոճակներով մեծացրու, բարձրացրու կամ պտտիր։" },
  { icon: Hand, title: "Նայիր բոլոր կողմերից", text: "Դատարկ տեղից քաշիր՝ պտտելու համար։ Երկու մատով մոտեցրու և տեղաշարժիր։ Սխալվեցի՞ր. սեղմիր «Հետ»։" },
] as const;

export function Help() {
  const [page, setPage] = useState(0), { icon: Icon, title, text } = PAGES[page], last = page === PAGES.length - 1;
  const close = () => { try { localStorage.setItem("workshop-help", "1"); } catch { /* առանց հիշողության կբացվի նորից */ } store.set({ help: false }); };
  return (
    <Dialog title={title} onClose={close}>
      <div className="help"><Icon aria-hidden="true" /><p>{text}</p><span aria-label={`${page + 1}-րդը ${PAGES.length}-ից`}>{PAGES.map((_, i) => <i key={i} data-on={i === page} />)}</span></div>
      <div className="actions"><button type="button" className="soft" onClick={page ? () => setPage(page - 1) : close}>{page ? "Նախորդը" : "Բաց թողնել"}</button><button type="button" className="main" autoFocus onClick={last ? close : () => setPage(page + 1)}>{last ? "Սկսել" : "Հաջորդը"}</button></div>
    </Dialog>
  );
}

// Ինչ է անում այս ֆայլը. ցույց է տալիս սկզբի հուշումները. կանչում է editor.tsx-ը։
