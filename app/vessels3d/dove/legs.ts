import { SphereGeometry, Vector3 } from "three";
import { tube } from "./geometry";
import type { Kit } from "./kit";
import { SPHERE } from "./shape";
import { TAU } from "./util";

/** Ոտքերը և ճանկերը՝ գնդի վրա։ */
export function addLegs(kit: Kit) {
  const { model, add, polished, satin } = kit;
  // Հաստ, թեթև ծալված, թեփուկավոր ոտքեր (ազդրերը՝ փետրավոր, մարմնի մեջ), մատները հանգույցներով փաթաթում են գնդի կորը,
  // ճանկերը կեռ են և մտնում են գնդի մեջ։
  const S0 = new Vector3(0, SPHERE.y, 0), R = SPHERE.r;
  const onSphere = (n: Vector3, t: Vector3, u: number, lift: number) =>
    S0.clone().addScaledVector(n.clone().multiplyScalar(Math.cos(u)).addScaledVector(t, Math.sin(u)), R + lift);
  for (const side of [1, -1]) {
    const nF = new Vector3(1.3, 9.3, 2.7 * side).normalize();
    const ankle = S0.clone().addScaledVector(nF, R + 1.25);
    const scutes = (r0: number, r1: number, n: number) => (s: number) => (r0 + (r1 - r0) * s) * (1 + 0.06 * Math.sin(s * n * TAU));
    const leg = [new Vector3(3.6, 58, 3.5 * side), new Vector3(2.6, 56.2, 3.4 * side), new Vector3(2.4, 54.4, 3.2 * side), ankle];
    add(tube(leg, scutes(1.5, 1.05, 9), 20), satin, model);
    const knob = add(new SphereGeometry(1.15, 18, 12), satin, model);
    knob.position.copy(ankle);
    const fwd = new Vector3(1, 0, 0).addScaledVector(nF, -nF.x).normalize();
    const toe = (angle: number, len: number, r0: number) => {
      const t = fwd.clone().applyAxisAngle(nF, angle);
      const span = len / R, pts = [ankle.clone()];
      for (let i = 1; i <= 14; i++) { const k = i / 14; pts.push(onSphere(nF, t, 0.05 + k * span, 0.75 - 0.25 * k + 0.4 * (1 - k) ** 4)); }
      add(tube(pts, (s) => (r0 - 0.3 * r0 * s) * (1 + 0.13 * Math.max(0, Math.cos(s * 3 * TAU))), 14), satin, model);
      // ճանկ՝ կեռ, դեպի գնդի մակերես
      const claw: Vector3[] = [];
      for (let i = 0; i <= 8; i++) { const k = i / 8; claw.push(onSphere(nF, t, 0.05 + span + k * 0.16, 0.5 - 0.55 * k * k)); }
      add(tube(claw, (s) => r0 * 0.62 * Math.pow(1 - s, 0.8) + 0.02, 12), polished, model);
    };
    toe(-0.62, 5.4, 0.78); toe(0, 6.4, 0.82); toe(0.62, 5.4, 0.78); toe(Math.PI, 3.6, 0.72);
  }
}

// Ինչ է անում այս ֆայլը. ոտքերն ու ճանկերը. օգտագործում է aghavni.ts-ը։
