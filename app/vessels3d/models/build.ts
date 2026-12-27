import { BufferAttribute, Vector3, type MeshStandardMaterial } from "three";
import ASSETS from "../assets.json";
import type { VesselId } from "../items";
import { silverize } from "../silver";
import type { Bench } from "./bench";
import { contactShadow, metal } from "./pieces";
import { HEIGHT, type Banner, type Lathe } from "./types";

/** Կլոր առարկաները՝ պտտման մարմին նկարից (աշտանակ, խնկանոց, փարչ, սկիհ)։ */
async function buildRound(bench: Bench, id: "ashtanak" | "khnkaman" | "sapor" | "skih2") {
  const { fit } = bench;
  const { buildLathe } = await import("./lathe");
  const built = await buildLathe(bench, ASSETS[id] as Lathe, "silver");
  const { maxR } = built;
  if (id === "khnkaman") {
    // Ներսի պատը՝ մրոտ, մուգ (ոչ թե փայլուն), ինչպես իրական, ծխից սևացած խնկամանում։
    built.inner.color.set(0x2c2722); built.inner.roughness = 0.8; built.inner.envMapIntensity = 0.25;
    const { fillIncenseCup } = await import("./charcoal");
    fillIncenseCup(bench, ASSETS.khnkaman as Lathe, built.scale, built.bottom);
  }
  // Խնկաման՝ կադրի ներքևում, վերևը՝ ծխին (ինչպես տեսանյութում)։
  bench.target = new Vector3(0, id === "khnkaman" ? HEIGHT * 0.95 : HEIGHT / 2, 0);
  bench.distance = id === "sapor" ? fit(HEIGHT * 1.15, maxR * 3.2) : id === "khnkaman" ? fit(HEIGHT * 1.75, maxR * 2.4) : fit(HEIGHT, maxR * 2);
  if (id === "sapor") {
    // Փարչի բերանը բաց է (ինչպես սկիհը). ներսը՝ արծաթագույն, խորքում՝ մթնող։
    built.inner.color.set(0x9a968f); built.inner.metalness = 1; built.inner.roughness = 0.35; built.inner.envMapIntensity = 0.8;
    // Խորություն. ներսի պատը շուրթից դեպի հատակը աստիճանաբար մթնում է (գույնը՝ ըստ բարձրության, միայն ներսի նյութում)։
    const g = built.meshes[0].geometry, p = g.attributes.position as BufferAttribute, col = new Float32Array(p.count * 3);
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < p.count; i++) { y0 = Math.min(y0, p.getY(i)); y1 = Math.max(y1, p.getY(i)); }
    for (let i = 0; i < p.count; i++) { const k = (p.getY(i) - y0) / (y1 - y0), c = 0.12 + 0.88 * Math.pow(Math.max(0, (k - 0.55) / 0.45), 1.6); col.set([c, c, c], i * 3); }
    g.setAttribute("color", new BufferAttribute(col, 3)); built.inner.vertexColors = true;
  }
  if (id === "ashtanak") {
    // Արծաթ (տիրոջ սպասքը արծաթից է). լուսանկարը՝ մոխրագույն, բաժակի ներսը՝ արծաթագույն
    built.inner.color.set(0x8d8a84); built.inner.metalness = 1; built.inner.roughness = 0.4; built.inner.envMapIntensity = 0.9; const silver = silverize(built.meshes[0].material as MeshStandardMaterial); if (silver) bench.disposables.push(silver);
    const { addCandle, SLIM } = await import("./candle");
    for (const mesh of built.meshes) mesh.scale.set(SLIM, 1, SLIM);
    addCandle(bench, ASSETS.ashtanak as Lathe, built.texture, built.scale, built.bottom, maxR);
  }
}

async function buildDove(bench: Bench) {
  const { root, tick, disposables, fit } = bench;
  const { buildChrismDove } = await import("../aghavni");
  const built = await buildChrismDove({ light: bench.light, root, height: HEIGHT, tick, track: (item) => disposables.push(item), shadow: contactShadow });
  bench.lidToggle = built.toggle;
  bench.target = new Vector3(0, built.topY * 0.5, 0);
  bench.distance = fit(built.topY * 1.15, built.maxR * 2.2);
}

async function buildReliquary(bench: Bench) {
  const { root, tick, disposables, controls, fit, loadTexture, photoMaterial } = bench;
  const { buildReliquary2 } = await import("../masnatup2");
  const built = await buildReliquary2({
    root, height: HEIGHT, loadTexture, photoMaterial, tick,
    track: (item) => disposables.push(item),
    goldMetal: () => { const m = metal("gold"); disposables.push(m); return m; },
    shadow: contactShadow,
  });
  bench.lidToggle = built.toggle;
  // Մասնատուփի տակն էլ զարդարված է (խաչ). թույլ տալ նայել ներքևից։
  controls.maxPolarAngle = Math.PI - 0.35;
  bench.target = new Vector3(0, built.topY * 0.42, 0);
  bench.distance = fit(built.topY * 1.3, built.maxR * 2.4);
}

/** Կառուցում է ընտրված առարկան. ամեն մեկի կոդը բեռնվում է միայն իր բացվելիս։ */
export async function buildVessel(bench: Bench, id: VesselId) {
  switch (id) {
    case "ashtanak": case "khnkaman": case "sapor": case "skih2": return buildRound(bench, id);
    case "aghavni": return buildDove(bench);
    case "masnatup2": return buildReliquary(bench);
    case "masnatup3": return (await import("../masnatup3")).buildReliquary3(bench);
    case "grakal": return (await import("./lectern")).buildLectern(bench);
    case "burvar": return (await import("./censer")).buildCenser(bench);
    case "kshots": case "chachanch": return (await import("./disk")).buildDisk(bench, id);
    case "nshkhar": case "nshkhar-khachelutyun": return (await import("./bread")).buildBread(bench, id);
    case "maghzma": return (await import("./paten")).buildPaten(bench);
    case "tapanak": return (await import("./incense-boat")).buildIncenseBoat(bench);
    case "geghard": return (await import("./lance")).buildLance(bench);
    case "khach": return (await import("./cross")).buildCross(bench);
    default: return (await import("./banner")).buildBanner(bench, ASSETS[id] as Banner);
  }
}

// Ինչ է անում այս ֆայլը. ընտրված առարկայի id-ով կանչում է իր կառուցողին. կանչում է viewer.ts-ը։
