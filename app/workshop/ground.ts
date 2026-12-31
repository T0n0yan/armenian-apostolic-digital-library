// Սկանի գետինը (հատակը)՝ որն է հորիզոնական և ինչ բարձրության վրա է, և պատերի ուղղությունը։ Միայն թվեր, որ հեշտ ստուգվի։
import { Quaternion, Vector3, type BufferGeometry } from "three";

const UP = new Vector3(0, 1, 0);
type Face = { mid: Vector3; way: Vector3; size: number };

function facesOf({ index, attributes: { position: at } }: BufferGeometry): Face[] {
  const count = index?.count ?? at.count, list: Face[] = [];
  for (let i = 0; i + 2 < count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(at, index ? index.getX(i + k) : i + k)), mid = a.clone().add(b).add(c).divideScalar(3), way = b.sub(a).cross(c.sub(a)), size = way.length();
    if (size > 0) list.push({ mid, way: way.divideScalar(size), size });
  }
  return list;
}

/** Ամենամեծ հորիզոնական շերտը ներքևի մասում՝ բարձրությունը և հաստությունը։ */
function layer(faces: readonly Face[], up: Vector3, slope: number) {
  const flat = faces.map(({ mid, way, size }) => ({ y: mid.dot(up), size: Math.abs(way.dot(up)) > slope ? size : 0 })), ys = flat.map(({ y }) => y).sort((a, b) => a - b), low = ys[Math.floor(ys.length * 0.005)], high = ys[Math.floor(ys.length * 0.995)], step = (high - low) / 60 || 1, area = new Array<number>(60).fill(0);
  for (const { y, size } of flat) area[Math.max(0, Math.min(59, Math.floor((y - low) / step)))] += size;
  const sum = area.slice(0, 36).map((v, i) => (area[i - 1] ?? 0) + v + area[i + 1]), best = sum.indexOf(Math.max(...sum)), near = flat.filter(({ y, size }) => size && Math.abs(y - (low + (best + 0.5) * step)) < step * 1.5);
  const total = near.reduce((all, { size }) => all + size, 0);
  return { y: total ? near.reduce((all, { y, size }) => all + y * size, 0) / total : low, step };
}

/** Քանի աստիճան պտտել, որ պատերը ցանցին զուգահեռ լինեն (պատերն իրար ուղիղ անկյան տակ են, դրա համար՝ ×4)։ */
function wallTurn(faces: readonly Face[], tilt: Quaternion, floor: number) {
  let x = 0, z = 0;
  for (const { mid, way, size } of faces) { const side = way.clone().applyQuaternion(tilt); if (Math.abs(side.y) > 0.25 || mid.clone().applyQuaternion(tilt).y < floor) continue; const angle = Math.atan2(side.x, side.z) * 4; x += Math.sin(angle) * size; z += Math.cos(angle) * size; }
  return -(Math.atan2(x, z) / 4) * (180 / Math.PI);
}

/** `tilt`-ը մոտավոր է (տեսախցիկի ճանապարհից), այստեղ ճշտվում է հենց գետնով։ */
export function groundOf(geometry: BufferGeometry, tilt: Quaternion): { tilt: Quaternion; y: number; turn: number } {
  const faces = facesOf(geometry);
  let up = UP.clone().applyQuaternion(tilt.clone().invert());
  // Ամեն անգամ ավելի խիստ՝ նախ մինչև 18° թեքը, հետո 9°, հետո 5°
  for (const degrees of [18, 9, 5]) {
    const slope = Math.cos((degrees * Math.PI) / 180), { y, step } = layer(faces, up, slope), sum = new Vector3();
    for (const { mid, way, size } of faces) { const side = way.dot(up); if (Math.abs(side) > slope && Math.abs(mid.dot(up) - y) < step * 6) sum.addScaledVector(way, size * Math.sign(side)); }
    if (sum.length() > 0) up = sum.normalize();
  }
  const fixed = new Quaternion().setFromUnitVectors(up, UP), { y } = layer(faces, up, Math.cos((8 * Math.PI) / 180));
  return { tilt: fixed, y, turn: wallTurn(faces, fixed, y) };
}

// Ինչ է անում այս ֆայլը. գտնում է սկանի գետինը և պատերի ուղղությունը. կանչում է scan-layer.ts-ը։
