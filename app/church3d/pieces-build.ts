// Խաչքարի և քարե հիմքի ձևը՝ չափերից. նույն գծերն են, ինչ նախկինում scripts/church3d-ի khachkar-ը և standing-ը։
import { ExtrudeGeometry, Group, Mesh, Path, Shape, Vector2, type BufferGeometry, type MeshStandardMaterial } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Piece, PieceColor } from "./pieces";

type Points = [number, number][];
const box = (x0: number, z0: number, x1: number, z1: number): Points => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const circle = (r: number, x: number, z: number, count: number): Points => Array.from({ length: count }, (_, i) => [x + r * Math.cos((2 * Math.PI * i) / count), z + r * Math.sin((2 * Math.PI * i) / count)]);
/** Խաչի եզրագիծը՝ լայնացող ծայրերով, ներքևի ծայրը (0, z)-ում է։ */
function cross(h: number, z: number): Points {
  const w = h * 0.34, t = h * 0.07, f = h * 0.13, m = h * 0.62, e = h * 0.1;
  const half: Points = [[f, 0], [t, h * 0.14], [t, m - t], [w - e, m - t], [w, m - f], [w, m + f], [w - e, m + t], [t, m + t], [t, h * 0.88], [f, h]];
  return [...half, ...half.map(([x, y]): [number, number] => [-x, y]).reverse()].map(([x, y]) => [x, y + z]);
}

/** Մեկ քարը՝ իր տեղում կանգնած։ `paint`՝ նյութը գույնի անունից, `wrap`՝ քարաշարի կոորդինատները։ */
export function buildPiece(piece: Piece, paint: (color: PieceColor) => MeshStandardMaterial, wrap: (geometry: BufferGeometry) => BufferGeometry) {
  const { w, h } = piece, parts = new Map<PieceColor, BufferGeometry[]>();
  /** Հարթ պատկեր՝ `out` մետր առաջ, `depth` մետր հետ։ */
  const front = (color: PieceColor, points: Points, out: number, depth = 0.06, hole?: Points) => {
    const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
    if (hole) shape.holes.push(new Path(hole.map(([x, y]) => new Vector2(x, y))));
    const geometry = new ExtrudeGeometry(shape, { depth: out + depth, bevelEnabled: false }).translate(0, 0, -depth);
    parts.set(color, [...(parts.get(color) ?? []), geometry]);
  };
  const foot = piece.kind === "crowned" ? piece.foot ?? 0.5 : 0, plate = piece.red ? "red" : "plate";

  if (piece.kind === "slab") {
    const half = (piece.deep ?? 1) / 2;
    front("base", box(-w / 2, 0, w / 2, h), half, half);
  } else if (piece.kind === "leaning") {
    front("braid", [[-w / 2, -0.05], [w / 2, -0.05], [w / 2, h - 0.12], [w / 4, h], [-w / 4, h], [-w / 2, h - 0.12]], 0.1, 0.2);
    front(plate, box(-w / 2 + 0.1, 0.12, w / 2 - 0.1, h - 0.18), 0.12);
    front("relief", cross(h - 0.55 > 0.3 ? h - 0.55 : h * 0.5, 0.3), 0.17);
    front("relief", circle(0.12, 0, 0.23, 10), 0.17, 0.05, circle(0.06, 0, 0.23, 10));
  } else {
    const at = (points: Points): Points => points.map(([x, z]) => [x, z + foot]);
    if (foot) front("base", box(-w / 2 - 0.15, -0.15, w / 2 + 0.15, foot), 0.375, 0.375);
    front("braid", at(box(-w / 2, -0.06, w / 2, h)), 0.1, 0.24);
    front(plate, at(box(-0.37 * w, 0.14, 0.37 * w, h - 0.14 * w)), 0.125);
    const tall = Math.min(h * 0.62, w * 1.5), k = h - 0.2 * w - tall - 0.14 * w;
    front("relief", at(cross(tall, h - 0.2 * w - tall)), 0.18);
    if (k > 0.2) front("relief", at(circle(0.15 * w, 0, k, 8)), 0.18, 0.05, at(circle(0.08 * w, 0, k, 8)));
    if (foot) { // վերևի քիվը՝ երեք կլոր զարդով
      front("braid", at(box(-w / 2 - 0.05, h - 0.16, w / 2 + 0.05, h + 0.08)), 0.2, 0.28);
      for (const u of [-0.3 * w, 0, 0.3 * w]) front("relief", at(circle(0.055 * w + 0.02, u, h - 0.04, 8)), 0.23);
    }
  }

  const group = new Group();
  for (const [color, list] of parts) {
    const mesh = new Mesh(wrap(mergeGeometries(list)), paint(color));
    for (const geometry of list) geometry.dispose();
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  placePiece(group, piece);
  return group;
}

/** Քարը դնում է իր տեղը (Sculta-ի առանցքներից՝ three.js-ի)։ */
export function placePiece(group: Group, { x, y, z, a }: Piece) {
  group.position.set(x, z, -y);
  group.rotation.y = ((a + 90) * Math.PI) / 180;
}

// Ինչ է անում այս ֆայլը. կառուցում է մեկ խաչքարի կամ հիմքի 3D ձևը. կանչում է pieces-scene.ts-ը։
