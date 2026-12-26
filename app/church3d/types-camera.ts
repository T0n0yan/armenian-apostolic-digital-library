// Որտեղից է երևում ամբողջ եկեղեցին դրսից՝ ըստ պատուհանի չափի։
import { Vector3, type PerspectiveCamera } from "three";

/** Որ կողմից ենք նայում՝ հարավ-արևմուտքից, մի քիչ վերևից։ */
const SIDE = new Vector3(0.62, 0.34, 1).normalize();

/** Ամենամոտ տեղը, որտեղից ոչ մի անկյուն չի կտրվում, ինչպես էլ պտտես։ `size`՝ եկեղեցու չափերը։ */
export function wholeView(size: Vector3, camera: PerspectiveCamera, host: HTMLElement) {
  const half = Math.tan((camera.fov * Math.PI) / 360), wide = half * camera.aspect * 0.94;
  // Հեռախոսում վերևում անունն է, ներքևում՝ կոճակները. եկեղեցին դրանց արանքում է
  const narrow = host.clientWidth < 560, tall = Math.max(1, host.clientHeight);
  const above = half * (1 - (narrow ? 100 / tall : 0.06)), below = half * (1 - (narrow ? 120 / tall : 0.06));
  const radius = Math.hypot(size.x, size.z) / 2;
  const across = new Vector3(0, 1, 0).cross(SIDE).normalize(), up = SIDE.clone().cross(across);
  const points = [new Vector3(0, size.y, 0)];
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI) / 12, x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
    points.push(new Vector3(x, 0, z), new Vector3(x * 0.8, size.y * 0.5, z * 0.8));
  }
  let distance = Infinity, height = 0;
  for (let part = 0.25; part <= 0.55; part += 0.02) {
    const at = new Vector3(0, size.y * part, 0);
    const need = Math.max(...points.map((point) => {
      const p = point.clone().sub(at);
      const y = p.dot(up);
      return p.dot(SIDE) + Math.max(y > 0 ? y / above : -y / below, Math.abs(p.dot(across)) / wide);
    }));
    if (need < distance) { distance = need; height = at.y; }
  }
  const at = new Vector3(0, height, 0);
  return { at, distance, eye: at.clone().addScaledVector(SIDE, distance) };
}

/**
 * Որքան պտտվել եկեղեցու շուրջը (ռադիան), որ արևը երևա նրա կողքին՝ կադրի եզրի մոտ։ Ընտրում է կարճ ճանապարհը։
 * `way`՝ դեպի արևը, `eye`՝ տեսախցիկը եկեղեցու կենտրոնից։
 */
export function turnToSun(way: readonly [number, number, number], eye: Vector3, camera: PerspectiveCamera) {
  const beside = Math.atan((camera.aspect < 1 ? 0.84 : 0.66) * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect);
  const need = Math.atan2(way[2], way[0]) - Math.atan2(-eye.z, -eye.x);
  const [left, right] = [need - beside, need + beside].map((angle) => Math.atan2(Math.sin(angle), Math.cos(angle)));
  return Math.abs(left) < Math.abs(right) ? left : right;
}

/** Պտտում է տեսախցիկը ուղղաձիգ առանցքի շուրջը։ */
export function orbit(eye: Vector3, angle: number) {
  const x = eye.x * Math.cos(angle) - eye.z * Math.sin(angle), z = eye.x * Math.sin(angle) + eye.z * Math.cos(angle);
  return eye.set(x, eye.y, z);
}

/** Որքան կարելի է իջնել. փոքր պատուհանում՝ մինչև հորիզոն, ամբողջ էկրանում՝ մինչև գետին, որ կարելի լինի նայել ներքևից վեր (օրինակ՝ զանգին)։ */
export function lowestAngle(free: boolean, height: number, distance: number) {
  const level = Math.PI / 2 - 0.03;
  return free ? Math.max(level, Math.acos(Math.min(1, Math.max(-0.999, (0.5 - height) / distance)))) : level;
}

// Ինչ է անում այս ֆայլը. հաշվում է տեսախցիկի տեղը եկեղեցու դրսի տեսքի համար. կանչում է types-viewer.ts-ը։
