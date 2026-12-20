// Ժապավենը. փակ մագաղաթի երկու գլանի շուրջը փաթաթված օղակ և կնիքից կախված երկու ծայր (V-աձև կտրվածքով)։
import * as THREE from "three";

const WIDTH = 0.022;

/** Օղակ երկու շրջանագծի շուրջը (xz հարթությունում), y-ով՝ ժապավենի լայնությունը։ */
export function ribbonLoop(xL: number, xR: number, r: number) {
  const path: Array<[number, number]> = [];
  const steps = 28;
  for (let i = 0; i <= steps; i++) { const a = Math.PI / 2 - (Math.PI * i) / steps; path.push([xR + r * Math.cos(a), r * Math.sin(a)]); }
  for (let i = 0; i <= steps; i++) { const a = -Math.PI / 2 - (Math.PI * i) / steps; path.push([xL + r * Math.cos(a), r * Math.sin(a)]); }
  path.push(path[0]);
  const positions: number[] = [], index: number[] = [];
  path.forEach(([x, z], i) => {
    const wave = 0.0006 * Math.sin(i * 1.7);
    positions.push(x, -WIDTH / 2 + wave, z, x, WIDTH / 2 + wave, z);
    if (i > 0) { const a = (i - 1) * 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  return strip(positions, index);
}

/** Կախված ծայր. երեք սյուն (եզր, մեջտեղ, եզր), վերջում V կտրվածք։ `side`՝ −1 ձախ, 1 աջ։ */
export function ribbonTail(side: -1 | 1) {
  const rows = 14, length = 0.085, w = 0.016;
  const positions: number[] = [], index: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const along = -t * length;
    const sway = side * (0.004 + t * 0.024) + 0.003 * Math.sin(t * 5 + side);
    const z = 0.0025 * Math.sin(t * 6 + side * 1.3) - t * 0.004;
    for (const c of [-1, 0, 1]) {
      // ծայրի մեջտեղը վեր է քաշված (V-աձև կտրվածք)
      const notch = i === rows && c === 0 ? 0.011 : 0;
      positions.push(sway + (c * w) / 2, along + notch, z + Math.abs(c) * 0.0012);
    }
    if (i > 0) {
      const a = (i - 1) * 3;
      for (const c of [0, 1]) index.push(a + c, a + c + 3, a + c + 1, a + c + 1, a + c + 3, a + c + 4);
    }
  }
  return strip(positions, index);
}

function strip(positions: number[], index: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Մետաքսե մուգ կարմիր նյութ (երկկողմանի)։ */
export function ribbonMaterial() {
  return new THREE.MeshStandardMaterial({ name: "ribbon", color: 0x7a1414, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide, transparent: true });
}

// Ինչ է անում այս ֆայլը. կառուցում է փակ մագաղաթի ժապավենը և նրա կախված ծայրերը։ Կանչում է scroll.ts-ը (նկարների գեներատոր)։
