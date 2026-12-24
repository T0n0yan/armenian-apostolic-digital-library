import { CylinderGeometry, FrontSide, Mesh, MeshPhysicalMaterial, PlaneGeometry, Vector3 } from "three";
import ASSETS from "../assets.json";
import type { Bench } from "./bench";
import { latheGeometry } from "./lathe-geometry";
import { metal, contactShadow } from "./pieces";
import { pendulum, azimuthSpeed, hangingBell, projectedSphere } from "./swing";
import { type Disk, HEIGHT } from "./types";

/** Քշոց և ճաճանչ. ռելիեֆով սկավառակ (առջև + շրջված հետև), ոտքը՝ պտտման մարմին, քշոցի զանգուլակները՝ կախված։ */
export async function buildDisk(bench: Bench, kind: "kshots" | "chachanch") {
  const { root, disposables, tick, photoMaterial, loadTexture, fit } = bench;
  const data = ASSETS[kind] as Disk;
  const standUrl = data.standTex ?? data.bellTex ?? data.tex;
  const [texture, relief, standTexture] = await Promise.all([loadTexture(data.tex), loadTexture(data.relief), loadTexture(standUrl)]);
  relief.colorSpace = "";
  const scale = HEIGHT / data.h;
  const width = data.w * scale, height = data.h * scale;
  const material = new MeshPhysicalMaterial({
    map: texture, alphaTest: 0.45, displacementMap: relief, displacementScale: kind === "kshots" ? 0.05 : 0.012, bumpMap: texture, bumpScale: 1.6,
    metalness: 0.5, roughness: 0.38, envMapIntensity: 0.9, side: FrontSide,
  });
  disposables.push(material);
  const seg = bench.segs(240);
  const geometry = new PlaneGeometry(width, height, seg, Math.round((seg * data.h) / data.w));
  disposables.push(geometry);
  const front = new Mesh(geometry, material);
  // Հետևի կողմը՝ նույն սկավառակը շրջված (հետևից նույնն է երևում, ինչ առջևից)։
  const back = new Mesh(geometry, material);
  back.rotation.y = Math.PI;
  front.position.set((data.w / 2 - data.axis) * scale, height / 2, 0);
  back.position.set(-front.position.x, height / 2, 0);
  root.add(front, back);
  const stem = new Mesh(latheGeometry(data.parts[0], data.axis, data.w, data.h, scale, data.h), photoMaterial(standTexture));
  disposables.push(stem.geometry);
  root.add(stem);
  if (kind === "kshots") {
    const last = data.parts[0][data.parts[0].length - 1];
    const poleMaterial = metal("dark");
    const poleGeometry = new CylinderGeometry(last[1] * scale, last[1] * scale * 1.08, 1.2, 40);
    disposables.push(poleMaterial, poleGeometry);
    const pole = new Mesh(poleGeometry, poleMaterial);
    pole.position.y = -0.6;
    root.add(pole);
    // Զանգուլակներ՝ միայն դրանք են շարժվում, սկավառակը՝ ոչ։
    const bellMaterial = photoMaterial(standTexture, { bumpScale: 0.8, metalness: 0.55, roughness: 0.32 });
    const bells = (data.bells ?? []).map(([cx, cy, r, hook]) => {
      const bell = hangingBell(bench, r * scale, hook * scale, bellMaterial, projectedSphere(bench, cx, cy, r, data.w, data.h));
      bell.position.set((cx - data.axis) * scale, (data.h - (cy - r - hook)) * scale, 0);
      root.add(bell);
      return bell;
    });
    const swings = bells.map(() => pendulum(7 + Math.random() * 1.5, 1.6, 0.5));
    const speed = azimuthSpeed(bench);
    let lastW = 0;
    tick.push((t, dt) => {
      const w = speed(dt);
      const dw = Math.max(-3, Math.min(3, w - lastW));
      lastW = w;
      swings.forEach((p, i) => {
        p.kick(dw * 0.25 * (bells[i].position.x > 0 ? 1 : -1), dw * 0.15);
        p.step(dt, Math.sin(t * 1.3 + i) * 0.4, Math.cos(t * 1.1 + i * 2) * 0.3);
        bells[i].rotation.x = p.st.x; bells[i].rotation.z = p.st.z;
      });
    });
    bench.target = new Vector3(0, HEIGHT * 0.55, 0);
    bench.distance = fit(HEIGHT * 1.15, width);
  } else {
    const maxR = Math.max(...data.parts[0].map((r) => r[1])) * scale;
    root.add(contactShadow(maxR * 1.6));
    bench.target = new Vector3(0, HEIGHT / 2, 0);
    bench.distance = fit(HEIGHT, width);
  }
}

// Ինչ է անում այս ֆայլը. քշոցը և ճաճանչը. կանչում է build.ts-ը։
