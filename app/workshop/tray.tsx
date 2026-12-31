// «Ավելացնել»՝ մասերը մեծ նկարներով, խմբերով։ Սեղմելիս մասն ինքն է գտնում տեղը։
import { useRef } from "react";
import { GROUPS, ITEMS, type Item } from "./catalog";
import { server } from "./server";
import { store, useStore } from "./store";
import { thumb } from "./thumbs";
import type { V3 } from "./types";

/** Նկար պահանջող մասը նախ հարցնում է նկարը, հետո դրվում է դրա համամասնությամբ։ */
export async function addWithPicture(item: Item, file: File) {
  const { project } = store.state;
  if (!project) return;
  store.say("Նկարը բերում եմ…");
  try {
    const { file: image, ratio } = await server.image(project.id, file), [w, h, d] = item.size;
    store.add(item.type, { image, size: (item.type === "plan" ? [w, h, w * ratio] : [w, w * ratio, d]) as V3 });
  } catch (error) { store.say((error as Error).message); }
}

export function Tray() {
  const { space, group } = useStore(), pick = useRef<HTMLInputElement>(null), wanted = useRef<Item | null>(null);
  const groups = GROUPS[space], now = groups.some(([id]) => id === group) ? group : groups[0][0];
  const choose = (item: Item) => {
    if (item.image) { wanted.current = item; return pick.current?.click(); }
    if (item.draw) return store.set({ mode: "draw", drawType: item.type, line: [], sheet: null, selected: null });
    store.add(item.type);
  };
  return (
    <div className="tray">
      <div className="groups" role="tablist" aria-label="Մասերի խմբեր">{groups.map(([id, name]) => <button key={id} type="button" role="tab" aria-selected={id === now} onClick={() => store.set({ group: id })}>{name}</button>)}</div>
      <ul className="tiles">
        {ITEMS.filter((item) => item.space === space && item.group === now).map((item) => (
          <li key={item.type}><button type="button" onClick={() => choose(item)}><img src={thumb(item)} alt="" width="96" height="96" /><b>{item.name}</b><small data-need={item.need}>{item.need ? "Պետք է" : item.guide ? "Օգնական" : item.draw ? "Ուրիշ ձև" : "Եթե ունի"}</small><span>{item.help}</span></button></li>
        ))}
      </ul>
      <input ref={pick} type="file" accept="image/*" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file && wanted.current) void addWithPicture(wanted.current, file); }} />
    </div>
  );
}

// Ինչ է անում այս ֆայլը. մասերի ցուցակը. կանչում է editor.tsx-ը։
