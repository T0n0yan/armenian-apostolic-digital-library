import { BufferAttribute, BufferGeometry, FrontSide, Mesh, Vector3 } from "three";
import ASSETS from "../assets.json";
import type { Bench } from "./bench";
import { contactShadow } from "./pieces";
import type { Paten } from "./types";

/**
 * Մաղզմա. վերևը՝ ուղիղ վերևից արված լուսանկարը բևեռային պրոյեկցիայով (ամեն կետ՝ իր տեղում, առանց ձգման),
 * տակը՝ ներքևի տեսքի լուսանկարը, եզրի բարակ կողը՝ վերևի նկարի ամենադրսի գիծը։
 */
export async function buildPaten(bench: Bench) {
  const { controls, root, disposables, photoMaterial, loadTexture, fit } = bench;
  const data = ASSETS.maghzma as Paten;
  const [topTexture, bottomTexture] = await Promise.all([loadTexture(data.tex), loadTexture(data.bottom)]);
  const RADIUS = 1.35, SEG = 200;
  // rows՝ [r, y], uvR՝ նկարի որ շառավղից վերցնել, mirror՝ տակը (ներքևից նայելիս աջ ու ձախը շրջված են)
  const surface = (rows: number[][], uvR: (r: number) => number, mirror = false) => {
    const ring = SEG + 1;
    const pos = new Float32Array(rows.length * ring * 3), uv = new Float32Array(rows.length * ring * 2);
    rows.forEach(([r, y], i) => {
      for (let j = 0; j < ring; j++) {
        const t = (j / SEG) * Math.PI * 2, s = Math.sin(t), c = Math.cos(t);
        const k = (i * ring + j) * 3;
        pos[k] = r * s * RADIUS; pos[k + 1] = y * RADIUS; pos[k + 2] = r * c * RADIUS;
        const q = (i * ring + j) * 2, ru = uvR(r) * 0.5;
        uv[q] = 0.5 + ru * s; uv[q + 1] = 0.5 + (mirror ? ru : -ru) * c;
      }
    });
    const index: number[] = [];
    for (let i = 0; i < rows.length - 1; i++) {
      for (let j = 0; j < SEG; j++) { const a = i * ring + j, b = a + 1, c = a + ring, d = c + 1; index.push(a, c, b, b, c, d); }
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(pos, 3));
    geometry.setAttribute("uv", new BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    disposables.push(geometry);
    return geometry;
  };
  // Լուսանկարի լույսն արդեն նկարված է. արտացոլումը զուսպ, որ ոսկին և արծաթը չսպիտակեն։
  const topMaterial = photoMaterial(topTexture, { side: FrontSide, metalness: 0.22, roughness: 0.5, envMapIntensity: 0.32, bumpScale: 1.2 });
  const underMaterial = photoMaterial(bottomTexture, { side: FrontSide, metalness: 0.4, roughness: 0.45, envMapIntensity: 0.6, bumpScale: 0.5 });
  const edge = data.top.at(-1)!, under0 = data.under[0];
  root.add(new Mesh(surface(data.top, (r) => r * 0.998), topMaterial));
  root.add(new Mesh(surface([[1, edge[1]], [1, (edge[1] + under0[1]) / 2], under0], () => 0.993), topMaterial));
  root.add(new Mesh(surface(data.under, (r) => r * 0.995, true), underMaterial));
  root.add(contactShadow(RADIUS * 1.3));
  const height = Math.max(...data.top.map((row) => row[1])) * RADIUS;
  bench.target = new Vector3(0, height * 0.3, 0);
  bench.distance = fit(RADIUS * 1.2, RADIUS * 2) * 0.8;
  // Ուղիղ վերևից նայել (նախշը՝ մեկին մեկ) և ներքևից՝ տակը տեսնելու համար։
  controls.minPolarAngle = 0.02;
  controls.maxPolarAngle = Math.PI / 2 + 0.75;
}

// Ինչ է անում այս ֆայլը. մաղզման. կանչում է build.ts-ը։
