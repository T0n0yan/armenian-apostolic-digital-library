// Խաչքարերի խմբագրիչի վահանակը 3D պատուհանի ներքևում (միայն գլխավոր ադմինի համար)։
import { useEffect, useRef, useState, type RefObject } from "react";
import { ArrowDown, ArrowDownToLine, ArrowUp, Copy, Minus, Plus, RotateCcwSquare, RotateCwSquare, Trash2, Undo2 } from "lucide-react";
import { MOST_PIECES, PIECE_KINDS, type Piece, type PieceKind } from "./pieces";
import type { PieceEditor } from "./pieces-edit";
import { firstPieces, loadPieces, piecesUrl } from "./pieces-scene";
import type { TypesViewer } from "./types-viewer";

const NEW: Record<PieceKind, Pick<Piece, "w" | "h" | "foot" | "deep">> = { khachkar: { w: 0.9, h: 2 }, crowned: { w: 0.9, h: 1.9, foot: 0.5 }, leaning: { w: 0.7, h: 1.5 }, slab: { w: 2, h: 0.4, deep: 1.1 } };
const between = (low: number, value: number, high: number) => Math.min(high, Math.max(low, value));
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
type State = { list: Piece[]; chosen: number | null; past: Piece[][] };

export function PiecesPanel({ church, viewer, onClose }: { church: string; viewer: RefObject<TypesViewer | null>; onClose: () => void }) {
  const editor = useRef<PieceEditor | null>(null);
  const [state, setState] = useState<State | null>(null);
  /** Ինչ է հիմա պահված կայքում։ */
  const [saved, setSaved] = useState<Piece[]>([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const change = (make: (list: Piece[]) => Piece[], chosen?: number | null) => { setNote(""); setState((now) => now && { list: make(now.list), chosen: chosen === undefined ? now.chosen : chosen, past: [...now.past.slice(-40), now.list] }); };
  const edit = (index: number, fields: Partial<Piece>) => change((list) => list.map((piece, i) => i === index ? { ...piece, ...fields } : piece));

  useEffect(() => {
    let live = true;
    void Promise.all([loadPieces(church, true), viewer.current?.editPieces({
      onPick: (chosen) => { setNote(""); setState((now) => now && { ...now, chosen }); },
      onMove: (index, x, y) => edit(index, { x, y }),
    })]).then(([list, made]) => {
      if (!live || !made) { made?.dispose(); return; }
      editor.current = made;
      setSaved(list);
      setState({ list, chosen: null, past: [] });
    }).catch(() => { if (live) setNote("Չբացվեց։ Փակիր և նորից փորձիր։"); });
    return () => { live = false; editor.current?.dispose(); editor.current = null; };
  }, [church, viewer]);
  useEffect(() => { if (state) editor.current?.draw(state.list, state.chosen); }, [state]);

  if (!state) return <div className="guide-stage-pieces"><p>{note || "Բացվում է…"}</p><div className="guide-stage-pieces-end"><button type="button" onClick={onClose}>Փակել</button></div></div>;
  const { list, chosen, past } = state, piece = chosen === null ? undefined : list[chosen], dirty = !same(list, saved);

  const add = (kind: PieceKind) => { const at = editor.current?.spot(); if (at && list.length < MOST_PIECES) change((all) => [...all, { kind, ...at, ...NEW[kind] }], list.length); };
  const scale = (by: number) => piece && edit(chosen!, { w: between(0.2, piece.w * by, 8), h: between(0.1, piece.h * by, 8), ...(piece.deep ? { deep: between(0.1, piece.deep * by, 8) } : {}), ...(piece.foot ? { foot: between(0.1, piece.foot * by, 4) } : {}) });
  const lift = (by: number) => piece && edit(chosen!, { z: between(-10, piece.z + by, 60) });
  const spin = (by: number) => piece && edit(chosen!, { a: (piece.a + by) % 360 });
  const save = async () => {
    setBusy(true);
    setNote("");
    try {
      const answer = await fetch("/api/church-pieces", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ church, pieces: same(list, firstPieces(church)) ? null : list }) });
      if (!answer.ok) throw new Error(String(answer.status));
      setSaved(list);
      setNote("Պահված է, արդեն երևում է բոլորին։");
      void fetch(piecesUrl(church), { cache: "reload" }).catch(() => undefined); // այս սարքի հին պատճենը թարմացնել
    } catch { setNote("Չպահվեց։ Ստուգիր կապը և նորից սեղմիր «Պահել»։"); }
    setBusy(false);
  };
  const close = () => {
    if (dirty && !window.confirm("Փոփոխությունները պահված չեն։ Փակե՞լ առանց պահելու։")) return;
    editor.current?.draw(saved, null);
    onClose();
  };
  const tools: [string, typeof Copy, () => unknown][] = piece ? [
    ["Ձախ", RotateCcwSquare, () => spin(-15)], ["Աջ", RotateCwSquare, () => spin(15)], ["Վերև", ArrowUp, () => lift(0.1)], ["Ներքև", ArrowDown, () => lift(-0.1)],
    ["Գետնին", ArrowDownToLine, () => edit(chosen!, { z: editor.current?.ground(piece) ?? piece.z })],
    ["Փոքր", Minus, () => scale(1 / 1.1)], ["Մեծ", Plus, () => scale(1.1)],
    ["Կրկնել", Copy, () => list.length < MOST_PIECES && change((all) => [...all, { ...piece, x: between(-80, piece.x + 1, 80), y: between(-80, piece.y + 1, 80) }], list.length)],
    ["Ջնջել", Trash2, () => change((all) => all.filter((_, i) => i !== chosen), null)],
  ] : [];

  return <div className="guide-stage-pieces" role="group" aria-label="Խաչքարերի խմբագրիչ">
    <p role="status">{note || (piece ? `${PIECE_KINDS[piece.kind]}. քաշիր՝ տեղափոխելու համար` : "Սեղմիր խաչքարին կամ ավելացրու նորը")}</p>
    {piece ? <div className="guide-stage-pieces-tools">
      {tools.map(([name, Icon, act]) => <button key={name} type="button" onClick={act}><Icon aria-hidden="true" size={18} />{name}</button>)}
      <button type="button" onClick={() => setState({ ...state, chosen: null })}><Plus aria-hidden="true" size={18} />Նոր</button>
    </div> : <div className="guide-stage-pieces-new">
      {(Object.keys(PIECE_KINDS) as PieceKind[]).map((kind) => <button key={kind} type="button" onClick={() => add(kind)}><Plus aria-hidden="true" size={16} />{PIECE_KINDS[kind]}</button>)}
    </div>}
    <div className="guide-stage-pieces-end">
      <button type="button" disabled={!past.length} onClick={() => setState({ list: past[past.length - 1], chosen: null, past: past.slice(0, -1) })}><Undo2 aria-hidden="true" size={16} />Հետ</button>
      <button type="button" disabled={same(list, firstPieces(church))} onClick={() => change(() => firstPieces(church), null)}>Սկզբնականը</button>
      <button type="button" onClick={close}>Փակել</button>
      <button type="button" data-main disabled={!dirty || busy} onClick={() => void save()}>{busy ? "Պահվում է…" : "Պահել"}</button>
    </div>
  </div>;
}

// Ինչ է անում այս ֆայլը. խաչքարերը ավելացնելու, պտտելու, ջնջելու և պահելու կոճակները. բացում է guide-stage.tsx-ը՝ միայն գլխավոր ադմինի մոտ։
