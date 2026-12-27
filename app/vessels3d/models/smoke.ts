import { BufferAttribute, BufferGeometry, ShaderMaterial, NormalBlending, DynamicDrawUsage, DoubleSide, Mesh, Vector3 } from "three";
import { createFluidSmoke, fluidSupported, type SmokeSource } from "../smoke-fluid";
import type { Bench } from "./bench";
import { azimuthSpeed } from "./swing";

/**
 * Խնկի ծուխ՝ բարակ «թելեր» (ինչպես տեսանյութում). աղբյուրից ամեն 1/50 վրկ նոր կետ է ծնվում, կետերը բարձրանում են,
 * օդի պտտահողմային հոսքը և պատահական հրումները ոլորում են թելը (որքան բարձր, այնքան ուժեղ), թելը լայնանում ու մարում է։
 * Կետերն աշխարհի կոորդինատներում են. ճոճելիս թելը հետք է թողնում, իսկ մոդելը պտտելիս (տեսախցիկի պտույտ) «քամին» թեքում է ծուխը։
 */
function smoke(bench: Bench, source: () => { at: Vector3; strength: number }) {
  const { camera, controls, root, disposables, tick } = bench;
  const STRANDS = 3, M = 340, EMIT = 1 / 50;
  const total = STRANDS * M;
  const P = new Float32Array(total * 3), V = new Float32Array(total * 3), age = new Float32Array(total).fill(1e9), life = new Float32Array(total).fill(1);
  const born = new Float32Array(total), str = new Float32Array(total);
  const heads = new Int32Array(STRANDS);
  const seeds = Array.from({ length: STRANDS }, () => Math.random() * 100);
  const pos = new Float32Array(total * 2 * 3), u = new Float32Array(total * 2), al = new Float32Array(total * 2);
  const index: number[] = [];
  for (let sI = 0; sI < STRANDS; sI++) for (let i = 0; i < M - 1; i++) {
    const a0 = (sI * M + i) * 2, b0 = (sI * M + i + 1) * 2;
    index.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0);
  }
  for (let i = 0; i < total; i++) { u[i * 2] = 0; u[i * 2 + 1] = 1; }
  const geometry = new BufferGeometry();
  const posA = new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage), alA = new BufferAttribute(al, 1).setUsage(DynamicDrawUsage);
  geometry.setAttribute("position", posA);
  geometry.setAttribute("aU", new BufferAttribute(u, 1));
  geometry.setAttribute("aA", alA);
  geometry.setIndex(index);
  const material = new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, blending: NormalBlending,
    vertexShader: `attribute float aU; attribute float aA; varying float vU; varying float vA;
      void main() { vU = aU; vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying float vU; varying float vA;
      void main() { float e = 1.0 - pow(abs(vU * 2.0 - 1.0), 1.6); float a = vA * e * e; if (a < 0.003) discard; gl_FragColor = vec4(0.86, 0.86, 0.89, a); }`,
  });
  disposables.push(geometry, material);
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  root.add(mesh);
  let clockT = 0, carry = 0, lastAz = controls.getAzimuthalAngle(), wind = 0;
  const tmp = new Vector3(), view = new Vector3(), tan = new Vector3(), side = new Vector3();
  tick.push((t, dt) => {
    clockT = t;
    const { at, strength } = source();
    // Պտույտ → քամի (տեսախցիկի պտույտի արագությանը հակառակ, մեղմ մարում)։
    const az = controls.getAzimuthalAngle();
    let dAz = az - lastAz; if (dAz > Math.PI) dAz -= 2 * Math.PI; if (dAz < -Math.PI) dAz += 2 * Math.PI;
    lastAz = az;
    wind += (dAz / Math.max(dt, 1e-3)) * 0.06 - wind * Math.min(1, dt * 1.5);
    const wx = Math.cos(az) * wind, wz = -Math.sin(az) * wind;
    carry += dt;
    while (carry >= EMIT) {
      carry -= EMIT;
      for (let sI = 0; sI < STRANDS; sI++) {
        const h = (heads[sI] = (heads[sI] + 1) % M), i = sI * M + h;
        P[i * 3] = at.x + (Math.random() - 0.5) * 0.004; P[i * 3 + 1] = at.y; P[i * 3 + 2] = at.z + (Math.random() - 0.5) * 0.004;
        V[i * 3] = (Math.random() - 0.5) * 0.01; V[i * 3 + 1] = 0.16 * strength; V[i * 3 + 2] = (Math.random() - 0.5) * 0.01;
        age[i] = 0; life[i] = (5 + Math.random() * 2) * (sI === 0 ? 1.2 : 1); born[i] = at.y; str[i] = strength * (sI === 0 ? 1 : 0.55);
      }
    }
    for (let i = 0; i < total; i++) {
      if (age[i] >= life[i]) continue;
      age[i] += dt;
      const sI = Math.floor(i / M), sd = seeds[sI];
      const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      const hgt = Math.max(0, y - born[i]);
      const turb = 0.02 + 0.7 * Math.min(1, hgt / 1.3) ** 2;
      const fx = Math.sin(y * 3.4 - clockT * 1.1 + sd) + 0.55 * Math.sin(y * 7.3 + clockT * 1.6 + z * 5 + sd * 2) + 0.5 * Math.sin(clockT * 0.31 + sd * 3);
      const fz = Math.cos(y * 3.1 + clockT * 0.9 + sd * 1.7) + 0.55 * Math.cos(y * 6.9 - clockT * 1.4 + x * 5 + sd) + 0.5 * Math.cos(clockT * 0.23 + sd * 5);
      // պատահական փոքր հրումներ՝ որ ձևը չկրկնվի
      const kick = (Math.random() - 0.5) * turb * 0.25;
      V[i * 3] += (fx * turb * 0.35 + kick + wx * (0.4 + hgt)) * dt - V[i * 3] * 1.1 * dt;
      V[i * 3 + 2] += (fz * turb * 0.35 - kick + wz * (0.4 + hgt)) * dt - V[i * 3 + 2] * 1.1 * dt;
      V[i * 3 + 1] += ((0.2 - hgt * 0.05) * str[i] / Math.max(str[i], 0.3) - V[i * 3 + 1]) * 0.8 * dt;
      P[i * 3] = x + V[i * 3] * dt; P[i * 3 + 1] = y + V[i * 3 + 1] * dt; P[i * 3 + 2] = z + V[i * 3 + 2] * dt;
    }
    // Ժապավեն՝ միշտ դեպի տեսախցիկ։
    for (let sI = 0; sI < STRANDS; sI++) for (let k = 0; k < M; k++) {
      const i = sI * M + ((heads[sI] - k + M) % M), slot = sI * M + k;
      const alive = age[i] < life[i];
      const j = sI * M + ((heads[sI] - k - 1 + M) % M);
      tmp.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      if (alive && age[j] < life[j]) tan.set(P[j * 3] - tmp.x, P[j * 3 + 1] - tmp.y, P[j * 3 + 2] - tmp.z); else tan.set(0, 1, 0);
      view.copy(camera.position).sub(tmp);
      side.crossVectors(tan, view).normalize();
      const kk = Math.min(1, age[i] / life[i]);
      const w = (0.004 + 0.06 * kk ** 1.3) * (sI === 0 ? 1 : 0.8);
      const breakup = 0.8 + 0.2 * Math.sin(k * 0.35 + seeds[sI]) * Math.sin(k * 0.13 + clockT * 0.5);
      const alpha = alive ? Math.min(1, age[i] / 0.15) * (1 - kk) ** 1.4 * 0.62 * str[i] * (kk > 0.25 ? breakup : 1) : 0;
      const q = slot * 6;
      pos[q] = tmp.x - side.x * w; pos[q + 1] = tmp.y - side.y * w; pos[q + 2] = tmp.z - side.z * w;
      pos[q + 3] = tmp.x + side.x * w; pos[q + 4] = tmp.y + side.y * w; pos[q + 5] = tmp.z + side.z * w;
      al[slot * 2] = al[slot * 2 + 1] = alpha;
    }
    posA.needsUpdate = true; alA.needsUpdate = true;
  });
}

/**
 * Խնկի ծուխ՝ հեղուկի սիմուլյացիա (`smoke-fluid.ts`), եթե սարքը թույլ է տալիս, այլապես՝ հին ժապավենային ծուխը։
 * Ձեռքով պտտելիս՝ քամի. օդը «մնում է» տեղում, ծուխը թեքվում է պտույտին հակառակ։
 * Հանգիստ ինքնապտույտը քամի չի տալիս (այլապես ծուխը միշտ մի կողմ կթեքվեր)։
 */
export function incenseSmoke(bench: Bench, bottom: Vector3, width: number, height: number, list: () => SmokeSource[], calm = 1) {
  const { renderer, camera, controls, root, disposables, tick } = bench;
  if (!fluidSupported(renderer)) { smoke(bench, () => list()[0]); return; }
  const fluid = createFluidSmoke(renderer, camera, bottom, width, height, list, bench.light, calm);
  bench.pending.push(fluid.ready);
  root.add(fluid.group);
  disposables.push(fluid);
  const speed = azimuthSpeed(bench);
  let wind = 0;
  tick.push((t, dt) => {
    const w = speed(dt);
    const goal = controls.autoRotate ? 0 : Math.max(-0.5, Math.min(0.5, -w * 0.35));
    wind += (goal - wind) * Math.min(1, dt * 2.5);
    fluid.update(t, dt, wind);
    if (fluid.filling()) bench.wake(); // շատ թույլ հեռախոսում ծուխը կիսատ չկանգնի
  });
  // Ծուխը հարթության վրա է. վերևից առավելագույնը ~35°, որ հարթությունը չերևա։
  controls.minPolarAngle = Math.PI / 2 - (35 * Math.PI) / 180;
}

// Ինչ է անում այս ֆայլը. խնկի ծուխը (հեղուկ կամ պարզ ժապավեն). կանչում են charcoal.ts-ը և censer.ts-ը։
