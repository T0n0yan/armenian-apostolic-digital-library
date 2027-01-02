// Խաչքարերը մատով տեղաշարժելը 3D պատուհանում (միայն գլխավոր ադմինի համար)։
import { Box3, BoxHelper, Plane, Raycaster, Vector2, Vector3, type Group, type Object3D, type PerspectiveCamera } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Piece } from "./pieces";
import type { Pieces } from "./pieces-scene";

export type PieceHooks = { onPick: (index: number | null) => void; onMove: (index: number, x: number, y: number) => void };
export type PieceEditor = { draw: (list: readonly Piece[], chosen: number | null) => void; /** Նոր քարի տեղը՝ եկեղեցու առաջ, նայողի կողմից։ */ spot: () => Pick<Piece, "x" | "y" | "z" | "a">; /** Ինչ բարձրության վրա է գետինը կամ հիմքը քարի տակ։ */ ground: (piece: Piece) => number; dispose: () => void };
type Bench = { host: HTMLElement; camera: PerspectiveCamera; controls: OrbitControls; church: string; model: Group; pieces: Pieces; redraw: () => void };

export function createPieceEditor({ host, camera, controls, church, model, pieces, redraw }: Bench, { onPick, onMove }: PieceHooks): PieceEditor {
  const ray = new Raycaster(), floor = new Plane(), hit = new Vector3(), up = new Vector3(0, 1, 0), { group } = pieces;
  let frame: BoxHelper | null = null, drag: { index: number; id: number; item: Object3D; from: Vector3; grip: Vector3; moved: boolean } | null = null;
  let tap: { x: number; y: number } | null = null;

  const mark = (item: Object3D | undefined) => {
    if (frame) { frame.removeFromParent(); frame.dispose(); frame = null; }
    if (!item) return;
    frame = new BoxHelper(item, "#ffc94d");
    frame.material.depthTest = false; // երևում է նաև պատի հետևից
    frame.renderOrder = 9;
    model.parent?.add(frame);
  };
  const aim = (event: PointerEvent, dx = 0, dy = 0) => {
    const at = host.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((event.clientX + dx - at.left) / at.width) * 2 - 1, 1 - ((event.clientY + dy - at.top) / at.height) * 2), camera);
  };
  /** Քարը մատի տակ. մատով՝ նաև մինչև 12px կողքից, որովհետև հեռվից խաչքարը փոքր է։ */
  const touch = (event: PointerEvent) => {
    const near = event.pointerType === "touch" ? [0, 12] : [0, 5];
    for (const r of near) for (let i = 0; i < (r ? 8 : 1); i++) {
      aim(event, r * Math.cos((i * Math.PI) / 4), r * Math.sin((i * Math.PI) / 4));
      const found = ray.intersectObject(model, true)[0];
      let item: Object3D | null = found?.object ?? null;
      while (item && item.parent !== group) item = item.parent;
      if (item) return { item, found };
    }
    return { item: null, found: undefined };
  };
  const down = (event: PointerEvent) => {
    if (!event.isPrimary || event.button || !(event.target instanceof HTMLCanvasElement)) return;
    const { item, found } = touch(event);
    if (!item || !found) { tap = { x: event.clientX, y: event.clientY }; return; }
    event.stopPropagation(); // տեսախցիկը չի պտտվում, շարժվում է քարը
    floor.setFromNormalAndCoplanarPoint(up, found.point);
    const index = group.children.indexOf(item);
    drag = { index, id: event.pointerId, item, from: item.position.clone(), grip: found.point.clone(), moved: false };
    onPick(index);
  };
  const move = (event: PointerEvent) => {
    if (drag?.id !== event.pointerId) return;
    aim(event);
    if (!ray.ray.intersectPlane(floor, hit)) return;
    const shift = hit.sub(drag.grip);
    if (!drag.moved && shift.length() < 0.06) return; // պարզ սեղմումը քարը չի շարժում
    drag.moved = true;
    const limit = (value: number) => Math.max(-80, Math.min(80, value));
    drag.item.position.set(limit(drag.from.x + shift.x), drag.from.y, limit(drag.from.z + shift.z));
    frame?.update();
    redraw();
  };
  const end = (event: PointerEvent) => {
    if (drag?.id === event.pointerId) {
      const { index, item, moved } = drag;
      drag = null;
      if (moved) onMove(index, item.position.x, -item.position.z);
    } else if (tap && event.isPrimary) {
      if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < 6) onPick(null);
    }
    tap = null;
  };
  host.addEventListener("pointerdown", down, true);
  window.addEventListener("pointermove", move);
  for (const name of ["pointerup", "pointercancel"] as const) window.addEventListener(name, end);

  /** Մոդելի չափը՝ առանց խաչքարերի, իր սեփական առանցքներով։ */
  const size = () => {
    group.removeFromParent();
    const box = new Box3().setFromObject(model).translate(model.position.clone().negate());
    model.add(group);
    return box;
  };
  /** Ամենավերին մակերեսը `top`-ից ներքև (`skip`՝ ինքը քարը)։ */
  const under = (x: number, z: number, top: number, skip?: Object3D) => {
    ray.set(new Vector3(x, top, z).add(model.position), new Vector3(0, -1, 0));
    const found = ray.intersectObject(model, true).find(({ object }) => { for (let node: Object3D | null = object; node; node = node.parent) if (node === skip) return false; return true; });
    return found ? found.point.y - model.position.y : size().min.y;
  };
  return {
    draw(list, chosen) {
      pieces.draw(church, list);
      group.updateMatrixWorld(true);
      mark(chosen === null ? undefined : group.children[chosen]);
      redraw();
    },
    spot() {
      const box = size(), way = camera.position.clone().sub(controls.target).setY(0).normalize(), middle = box.getCenter(new Vector3()), half = box.getSize(new Vector3()).multiplyScalar(0.5);
      const reach = Math.min(half.x / Math.max(0.01, Math.abs(way.x)), half.z / Math.max(0.01, Math.abs(way.z))) + 1.5;
      const x = middle.x + way.x * reach, z = middle.z + way.z * reach;
      return { x, y: -z, z: under(x, z, box.max.y + 1), a: Math.round((Math.atan2(-way.z, way.x) * 180) / Math.PI / 15) * 15 };
    },
    ground: (piece) => under(piece.x, -piece.y, piece.z + 0.6, group.children.find((item) => item.position.x === piece.x && item.position.z === -piece.y && item.position.y === piece.z)),
    dispose() {
      mark(undefined);
      host.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointermove", move);
      for (const name of ["pointerup", "pointercancel"] as const) window.removeEventListener(name, end);
      redraw();
    },
  };
}

// Ինչ է անում այս ֆայլը. 3D պատուհանում խաչքարը ընտրելն ու քաշելը. բեռնում է types-viewer.ts-ը, միայն խմբագրելիս։
