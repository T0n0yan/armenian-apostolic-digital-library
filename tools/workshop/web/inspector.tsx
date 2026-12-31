// Ընտրված մասը՝ չափեր, քար, պատճեն, հայելի, շարք, ջնջել։
import { Copy, FlipHorizontal2, Grid3x3, Image, RotateCw, Rows3, Trash2, X } from "lucide-react";
import { useRef, useState } from "react";
import { Slider, markOnce } from "./bits";
import { itemOf } from "./catalog";
import { copy, everySide, mirror, row } from "./copies";
import { isRound } from "./handles";
import { LOOKS, lookOf } from "./looks";
import { server } from "./server";
import { store, useStore } from "./store";
import type { Part, V3 } from "./types";

function Colors({ part, slot, name }: { part: Part; slot: "look" | "look2"; name: string }) {
  const now = lookOf(part[slot] ?? part.look);
  return (
    <fieldset className="colors"><legend>{name}՝ {now.name}</legend>
      <div>{LOOKS.filter(({ id }) => id !== "dark").map(({ id, name: title, color }) => <button key={id} type="button" style={{ background: color }} aria-label={title} title={title} aria-pressed={id === now.id} onClick={() => { markOnce(`${part.id}${slot}${id}`); store.patch(part.id, { [slot]: id }); }} />)}</div>
    </fieldset>
  );
}

export function Inspector() {
  const { selected } = useStore(), part = store.part(), [count, setCount] = useState(3), pick = useRef<HTMLInputElement>(null);
  const item = part && itemOf(part.space, part.type);
  if (!selected || !part || !item) return null;
  const { id, size } = part, round = isRound(part), wall = item.seat === "wall", parts = store.parts;
  const change = (axis: 0 | 1 | 2, value: number) => { const next = [...size] as V3; next[axis] = value; if (round && axis === 0) next[2] = value; store.size(id, next); };
  const most = (axis: number) => Math.max(item.size[axis] * 3, axis === 1 ? 6 : 4), step = (axis: number) => (item.size[axis] < 1 ? 0.05 : 0.1);
  const picture = async (file: File) => { try { const { project } = store.state; const { file: image, ratio } = await server.image(project!.id, file); store.mark(); store.patch(id, { image, size: part.type === "plan" ? [size[0], size[1], size[0] * ratio] : [size[0], size[0] * ratio, size[2]] }); } catch (error) { store.say((error as Error).message); } };
  return (
    <section className="inspector" aria-label={`Ընտրված է՝ ${item.name}`}>
      <header><div><h2>{item.name}</h2><p>{item.help}</p></div><button type="button" className="round" onClick={() => store.set({ selected: null })} aria-label="Փակել"><X /></button></header>
      <div className="quick">
        <button type="button" onClick={() => store.apply(copy(parts, id), "")}><Copy />Պատճենել</button>
        <button type="button" onClick={() => store.apply(mirror(parts, id), "Դիմացի կողմում արդեն կա, կամ մասը հենց մեջտեղում է")}><FlipHorizontal2 />Դիմացն էլ</button>
        {!wall && <button type="button" onClick={() => { store.mark(); store.turn(id, part.rot + 90); }}><RotateCw />Պտտել</button>}
        {wall && <button type="button" onClick={() => store.apply(everySide(parts, id), "Մյուս կողմերում տեղ չկա, կամ արդեն դրված է")}><Grid3x3 />Բոլոր կողմերում</button>}
        <button type="button" className="danger" onClick={() => store.remove(id)}><Trash2 />Ջնջել</button>
      </div>
      <div className="scroll">
        {part.type !== "photo" && part.type !== "plan" ? null : <p className="note">Սա միայն օգնելու համար է։ Պատրաստի մոդելում չի երևա։</p>}
        {item.image && <button type="button" className="soft wide" onClick={() => pick.current?.click()}><Image />Փոխել նկարը</button>}
        <Slider id={`${id}-w`} name="Լայնություն" value={size[0]} min={0.1} max={most(0)} step={step(0)} onChange={(value) => change(0, value)} />
        {part.type !== "plan" && <Slider id={`${id}-h`} name="Բարձրություն" value={size[1]} min={0.02} max={most(1)} step={step(1)} onChange={(value) => change(1, value)} />}
        {!round && part.type !== "photo" && <Slider id={`${id}-d`} name={wall ? "Խորություն" : "Երկարություն"} value={size[2]} min={0.02} max={most(2)} step={step(2)} onChange={(value) => change(2, value)} />}
        <Slider id={`${id}-y`} name="Գետնից բարձր" value={part.at[1]} min={-3} max={40} onChange={(value) => store.lift(id, value)} />
        {!wall && <Slider id={`${id}-r`} name="Պտույտ" value={Math.round(part.rot) % 360} min={0} max={360} step={1} unit="°" onChange={(value) => store.turn(id, value)} />}
        {item.count && <Slider id={`${id}-n`} name={item.count[0]} value={part.count ?? item.count[1]} min={item.count[2]} max={item.count[3]} step={1} unit="" onChange={(value) => store.patch(id, { count: value })} />}
        {item.forms && <div className="forms" role="group" aria-label="Ձևը">{item.forms.map(([name, value]) => <button key={name} type="button" aria-pressed={(part.count ?? 1) === value} onClick={() => { store.mark(); store.patch(id, { count: value }); }}>{name}</button>)}</div>}
        {wall && <div className="row"><Slider quiet id={`${id}-row`} name="Շարք նույն պատին" value={count} min={2} max={12} step={1} unit=" հատ" onChange={setCount} /><button type="button" className="soft" onClick={() => store.apply(row(parts, id, count), "Այդքանը պատին չի տեղավորվում")}><Rows3 />Շարել</button></div>}
        {!item.guide && <Colors part={part} slot="look" name={item.look2 ? "Հիմնական գույն" : "Գույն"} />}
        {!item.guide && item.look2 && <Colors part={part} slot="look2" name="Երկրորդ գույն" />}
      </div>
      <input ref={pick} type="file" accept="image/*" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void picture(file); }} />
    </section>
  );
}

// Ինչ է անում այս ֆայլը. ընտրված մասի վահանակը. կանչում է editor.tsx-ը։
