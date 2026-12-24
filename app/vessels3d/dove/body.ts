import { BufferAttribute, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { finish, weldSeam, tube } from "./geometry";
import type { Kit } from "./kit";
import { scaleAt } from "./patterns";
import { rayToSurface, surfaceY } from "./shape";
import { TAU } from "./util";

/** Կափարիչի տեղն ու չափերը մեջքին (կտրվածքը մարմնի մեջ, օղակը՝ lid.ts-ում)։ */
export const LID = { LX: -2.6, RW: 3.5, RIN: 3.5 - 0.45, RF: 5.7 };

/** Մարմինը, կտուցը և աչքերը. վերադարձնում է կափարիչի բարձրությունը։ */
export function addBody(kit: Kit) {
  const { model, add, polished, plumage, eyeMat } = kit;
  const C = new Vector3(14, 74, 0); // կրծքի մեջ, որ պարանոցի ետևն ու մեջքը չձգվեն
  const P = new Vector3(8, 18, 0).normalize(), E1 = new Vector3(18, -8, 0).normalize(), E2 = new Vector3(0, 0, 1);
  const NU = kit.light ? 120 : 192, NV = kit.light ? 104 : 168;
  const pos: number[] = [], uv: number[] = [], index: number[] = [];
  const d = new Vector3();
  for (let j = 0; j <= NV; j++) {
    const phi = Math.PI * (1 - j / NV);
    for (let i = 0; i <= NU; i++) {
      const th = (i / NU) * TAU;
      d.copy(P).multiplyScalar(Math.cos(phi)).addScaledVector(E1, Math.cos(th) * Math.sin(phi)).addScaledVector(E2, Math.sin(th) * Math.sin(phi)).normalize();
      const r = rayToSurface(C.x, C.y, C.z, d.x, d.y, d.z);
      pos.push(C.x + d.x * r, C.y + d.y * r, C.z + d.z * r);
      // Մերկատոր. փետուրները ամենուր նույն ձևն ունեն, դեպի գլուխ՝ փոքրանում են
      const ph = Math.min(Math.PI - 0.07, Math.max(0.07, phi));
      uv.push((i / NU) * 6, (-Math.log(Math.tan(ph / 2)) * (24 / TAU)) / 4);
    }
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a = j * (NU + 1) + i, b = a + NU + 1;
    index.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const body = finish(pos, uv, index);
  weldSeam(body, NU, NV + 1);
  // փետուրների ռելիեֆը՝ նաև ձևի մեջ (եզրագիծը «թեփուկավոր» է)
  {
    const p = body.attributes.position as BufferAttribute, n = body.attributes.normal as BufferAttribute;
    for (let v = 0; v < p.count; v++) {
      const [h] = scaleAt(uv[v * 2] * 4, uv[v * 2 + 1] * 4);
      const off = (h - 0.4) * 0.55;
      p.setXYZ(v, p.getX(v) + n.getX(v) * off, p.getY(v) + n.getY(v) * off, p.getZ(v) + n.getZ(v) * off);
    }
    body.computeVertexNormals();
    weldSeam(body, NU, NV + 1);
  }

  // Կափարիչի տեղը մեջքին
  const { LX, RW, RF } = LID;
  let topY = -Infinity;
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; topY = Math.max(topY, surfaceY(LX + RF * Math.cos(a), RF * Math.sin(a))); }
  topY = Math.max(topY, surfaceY(LX, 0)) + 0.9;
  {
    const p = body.attributes.position as BufferAttribute, idx = body.index!;
    const keep: number[] = [];
    const cut = (v: number) => Math.hypot(p.getX(v) - LX, p.getZ(v)) < RW + 0.25 && p.getY(v) > topY - 9;
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i), b = idx.getX(i + 1), c = idx.getX(i + 2);
      if (!cut(a) && !cut(b) && !cut(c)) keep.push(a, b, c);
    }
    body.setIndex(keep);
  }
  add(body, plumage, model);

  // Բերան և կտուց (կտուցը՝ մյուռոնի ծորակ)
  const head = new Vector3(15.5, 91, 0);
  const surfAt = (from: Vector3, dir: Vector3) => from.clone().addScaledVector(dir, rayToSurface(from.x, from.y, from.z, dir.x, dir.y, dir.z));
  const beakDir = new Vector3(1, 0.12, 0).normalize();
  const beakBase = surfAt(head, beakDir);
  const up = new Vector3(0, 1, 0);
  // Կտուց՝ ամուր, հիմքում հաստ, վերինը թեթև կեռ, ներքևինը՝ կարճ, մեջտեղում բաց (ծորակ)։ Կտրվածքը՝ կողքերից սեղմված։
  const beak = (lift: number, angle: number, L: number, r0: number, hook: number) => {
    const dir = beakDir.clone().applyAxisAngle(new Vector3(0, 0, 1), angle);
    const pts: Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      pts.push(beakBase.clone().addScaledVector(beakDir, -1.7).addScaledVector(up, lift).addScaledVector(dir, (L + 1.7) * k).addScaledVector(up, -hook * k * k * k));
    }
    const g = tube(pts, (k) => r0 * Math.pow(1 - k, 0.7) + 0.07, 20);
    const c = beakBase.z;
    const pp = g.attributes.position as BufferAttribute;
    for (let i = 0; i < pp.count; i++) pp.setZ(i, c + (pp.getZ(i) - c) * 0.78);
    g.computeVertexNormals();
    return add(g, polished, model);
  };
  beak(0.42, 0.04, 4.6, 1.55, 0.75);
  beak(-0.7, -0.3, 3.4, 1.05, -0.2);
  const cere = add(new SphereGeometry(1, 20, 14), polished, model); // կտուցի հիմքի ուռուցիկ մասը
  cere.position.copy(beakBase).addScaledVector(up, 0.95).addScaledVector(beakDir, -0.3);
  cere.scale.set(1.5, 0.55, 0.85);
  const mouth = add(new SphereGeometry(0.75, 16, 12), eyeMat, model);
  mouth.position.copy(beakBase).addScaledVector(beakDir, 1.1).add(new Vector3(0, -0.2, 0));
  mouth.scale.set(2, 0.7, 0.75);
  // աչքեր՝ նշաձև, շուրջը՝ ռելիեֆ կոպ
  for (const side of [1, -1]) {
    const dir = new Vector3(0.4, 0.26, 0.88 * side).normalize();
    const at = surfAt(head, dir);
    const xAxis = beakDir.clone().addScaledVector(dir, -beakDir.dot(dir)).normalize();
    const yAxis = new Vector3().crossVectors(dir, xAxis);
    const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(xAxis, yAxis, dir));
    const ball = add(new SphereGeometry(1, 28, 18), eyeMat, model);
    ball.position.copy(at).addScaledVector(dir, -0.3);
    ball.quaternion.copy(q); ball.scale.set(1.3, 0.92, 0.75);
    const lid = add(new TorusGeometry(1.08, 0.3, 12, 36), polished, model);
    lid.position.copy(at).addScaledVector(dir, -0.12);
    lid.quaternion.copy(q); lid.scale.set(1.3, 0.92, 1);
  }
  return topY;
}

// Ինչ է անում այս ֆայլը. մարմինը, կտուցը և աչքերը. օգտագործում է aghavni.ts-ը։
