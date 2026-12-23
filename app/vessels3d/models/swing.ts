import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, Mesh, SphereGeometry, type Material } from "three";
import type { Bench } from "./bench";
import { metal } from "./pieces";

/** Ճոճանակ (երկու առանցքով). վերադարձնում է անկյուններն ու հարվածի ֆունկցիան։ */
export function pendulum(omega: number, damping: number, limit = 0.5) {
  const st = { x: 0, z: 0, vx: 0, vz: 0 };
  return {
    st,
    kick(vx: number, vz: number) { st.vx += vx; st.vz += vz; },
    step(dt: number, fx = 0, fz = 0) {
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      for (let i = 0; i < n; i++) {
        st.vx += (-omega * omega * Math.sin(st.x) - damping * st.vx + fx) * h;
        st.vz += (-omega * omega * Math.sin(st.z) - damping * st.vz + fz) * h;
        st.x += st.vx * h; st.z += st.vz * h;
        // Առավելագույն ճոճում. սահմանին հասնելիս կանգնում և հետ է գնում (չի պտտվում շուրջը)։
        if (Math.abs(st.x) > limit) { st.x = Math.sign(st.x) * limit; if (st.vx * st.x > 0) st.vx *= -0.25; }
        if (Math.abs(st.z) > limit) { st.z = Math.sign(st.z) * limit; if (st.vz * st.z > 0) st.vz *= -0.25; }
      }
    },
  };
}

/** Տեսախցիկի պտույտի արագությունը (ռադ/վրկ)՝ կախված մասերին «քամի» տալու համար։ */
export function azimuthSpeed(bench: Bench) {
  const { controls } = bench;
  let last = controls.getAzimuthalAngle();
  return (dt: number) => {
    const az = controls.getAzimuthalAngle();
    let d = az - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    last = az;
    return dt > 0 ? d / dt : 0;
  };
}

/** Կախված զանգուլակ՝ գնդակ + կեռիկ, ճոճվում է իր կախման կետի շուրջը։ */
export function hangingBell(bench: Bench, radius: number, hook: number, material: Material, sphere: BufferGeometry) {
  const { disposables } = bench;
  const pivot = new Group();
  const hookGeometry = new CylinderGeometry(radius * 0.09, radius * 0.09, hook, 8);
  hookGeometry.translate(0, -hook / 2, 0);
  disposables.push(hookGeometry);
  const hookMaterial = metal("dark");
  disposables.push(hookMaterial);
  const bell = new Mesh(sphere, material);
  bell.scale.setScalar(radius);
  bell.position.y = -hook - radius * 0.95;
  pivot.add(new Mesh(hookGeometry, hookMaterial), bell);
  return pivot;
}

/** Գնդի UV՝ առջևից նկարի վրա պրոյեկցիա (զանգուլակի իրական լուսանկարը)։ */
export function projectedSphere(bench: Bench, cx: number, cy: number, r: number, w: number, h: number) {
  const { disposables } = bench;
  const g = new SphereGeometry(1, 32, 20);
  const p = g.attributes.position as BufferAttribute, uv = g.attributes.uv as BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (cx + p.getX(i) * r * 0.92) / w, 1 - (cy - p.getY(i) * r * 0.92) / h);
  disposables.push(g);
  return g;
}

// Ինչ է անում այս ֆայլը. ճոճանակ, կախված զանգուլակներ. կանչում են censer.ts-ը, disk.ts-ը, smoke.ts-ը։
