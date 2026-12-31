// Գլխավոր էկրանը՝ իմ եկեղեցիները և նորը սկսելը։
import { ArrowLeft, Church, FileUp, Plus, RotateCcw, Smartphone, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatDayMonth } from "../utils/armenian-date";
import { Dialog } from "./bits";
import { Phone } from "./phone";
import { SAMPLES } from "./samples";
import { server, type Card } from "./server";
import { store, useStore } from "./store";
import { fromFile } from "./transfer";

function Fresh({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState(""), [kind, setKind] = useState("small"), [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try { store.open(await server.create(name.trim() || "Նոր եկեղեցի", SAMPLES.find(({ id }) => id === kind)!.make())); } catch (error) { store.say((error as Error).message); setBusy(false); }
  };
  return (
    <Dialog title="Նոր եկեղեցի" onClose={onClose}>
      <form onSubmit={(event) => { event.preventDefault(); void start(); }}>
        <label className="field">Ինչպե՞ս է կոչվում<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Օրինակ՝ մեր գյուղի եկեղեցին" maxLength={80} autoFocus /></label>
        <fieldset className="kinds"><legend>Ինչի՞ց սկսենք</legend>
          {SAMPLES.map(({ id, name: title, text }) => <label key={id} data-on={kind === id}><input type="radio" name="kind" checked={kind === id} onChange={() => setKind(id)} /><b>{title}</b><span>{text}</span></label>)}
        </fieldset>
        <p className="note">Օրինակը հետո կփոխես ինչպես ուզես։ Վիդեո ունե՞ս. սկսիր դատարկից և սեղմիր «Վիդեո»։</p>
        <div className="actions"><button type="button" className="soft" onClick={onClose}>Չեղարկել</button><button className="main" disabled={busy}>Սկսել</button></div>
      </form>
    </Dialog>
  );
}

export function Home() {
  const { local } = useStore(), [cards, setCards] = useState<Card[] | null>(null), [fresh, setFresh] = useState(false), [phone, setPhone] = useState(false), [gone, setGone] = useState<Card | null>(null), [fail, setFail] = useState(""), [trash, setTrash] = useState<Card[]>([]), [moving, setMoving] = useState(""), pick = useRef<HTMLInputElement>(null);
  const load = useCallback(() => { server.list().then((list) => { setCards(list); setFail(""); }).catch((error: Error) => setFail(error.message)); server.deleted().then(setTrash).catch(() => undefined); }, []);
  useEffect(load, [load]);
  const open = (id: string) => server.open(id).then((project) => store.open(project)).catch((error: Error) => store.say(error.message));
  const take = async (file: File) => {
    setMoving("Բացում եմ ֆայլը…");
    try { store.open(await fromFile(file, (part) => setMoving(`Տեղափոխում եմ՝ ${Math.round(part * 100)}%`))); } catch (error) { store.say((error as Error).message); }
    setMoving("");
  };
  return (
    <main className="home">
      <header>{server.site && <a className="soft" href="/admin"><ArrowLeft />Կառավարում</a>}<h1>Եկեղեցիների արհեստանոց</h1><p>Հավաքիր եկեղեցին մաս առ մաս՝ դրսից և ներսից։</p>{local && <button type="button" className="soft" onClick={() => setPhone(true)}><Smartphone />Հեռախոսով</button>}<button type="button" className="soft" disabled={Boolean(moving)} onClick={() => pick.current?.click()}><FileUp />{moving || "Բացել ֆայլից"}</button></header>
      <input ref={pick} type="file" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void take(file); }} />
      {fail && <p className="wrong" role="alert">{fail} <button type="button" className="soft" onClick={load}>Կրկին փորձել</button></p>}
      <ul className="cards">
        <li><button type="button" className="card fresh" onClick={() => setFresh(true)}><Plus /><b>Նոր եկեղեցի</b></button></li>
        {cards?.map((card) => (
          <li key={card.id}>
            <button type="button" className="card" onClick={() => void open(card.id)}>{card.cover ? <img src={server.coverOf(card)} alt="" /> : <span className="blank"><Church /></span>}<b>{card.name}</b><span>{card.parts} մաս, {formatDayMonth(new Date(card.changed))}</span></button>
            <button type="button" className="round bin" onClick={() => setGone(card)} aria-label={`Ջնջել՝ ${card.name}`}><Trash2 /></button>
          </li>
        ))}
      </ul>
      {trash.length > 0 && <details className="tips"><summary>Ջնջվածներ ({trash.length})</summary><ul className="media">{trash.map((card) => <li key={card.id}><span>{card.name}</span><button type="button" className="soft" onClick={() => server.restore(card.id).then(load).catch((error: Error) => store.say(error.message))}><RotateCcw />Վերադարձնել</button></li>)}</ul></details>}
      {fresh && <Fresh onClose={() => setFresh(false)} />}
      {phone && <Phone onClose={() => setPhone(false)} />}
      {gone && <Dialog title={`Ջնջե՞լ «${gone.name}»`} onClose={() => setGone(null)}><p>{server.site ? "Կտեղափոխվի «Ջնջվածներ»։ 30 օրվա ընթացքում կարելի է վերադարձնել։" : "Կտեղափոխվի Mac-ի «Ջնջվածներ» թղթապանակ։ Այնտեղից կարելի է վերադարձնել։"}</p><div className="actions"><button type="button" className="soft" onClick={() => setGone(null)}>Թողնել</button><button type="button" className="main danger" onClick={() => { const { id } = gone; setGone(null); server.remove(id).then(load).catch((error: Error) => store.say(error.message)); }}>Ջնջել</button></div></Dialog>}
    </main>
  );
}

// Ինչ է անում այս ֆայլը. ցույց է տալիս եկեղեցիների ցանկը և սկսում նորը. կանչում է app.tsx-ը։
