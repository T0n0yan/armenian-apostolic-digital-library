// Խունկի հատիկները տապանակի մեջ. անկանոն ձևի, սաթի գույնի կտորներ՝ կույտով, երկու կափարիչի տակ։
import { Color, IcosahedronGeometry, InstancedMesh, MeshPhysicalMaterial, Object3D, type BufferAttribute, type Group } from "three";
import type { Bench } from "./bench";
import { DEEP, HINGE, hull } from "./incense-boat-shape";

const TONES = [0xa86a1c, 0x8a5012, 0xbd8430, 0x6e3d0c, 0xc79a4c, 0x99601a];
/** Որքան են լցված անոթի կողքերը (եզրից ցած) և քանի հատիկ կա ամեն շերտում։ */
const LAYERS = [[0.62, 640], [0.54, 760], [0.46, 760], [0.39, 520], [0.33, 200]] as const;

/** Պատահական թիվ, որը ամեն բացելիս նույնն է. կույտը միշտ նույն տեսքն ունի։ */
function dice(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

/** Անկյունավոր խեժի կտոր։ */
function grain(k: number) {
  const g = new IcosahedronGeometry(1, 1), p = g.attributes.position as BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = 1 + 0.3 * Math.sin(x * 2.3 + k * 1.7) * Math.cos(y * 1.9 + k * 2.9) + 0.16 * Math.sin(z * 4.1 + k + x);
    p.setXYZ(i, x * f, y * f, z * f);
  }
  g.computeVertexNormals();
  return g;
}

export function incenseGrains(bench: Bench, boat: Group) {
  const roll = dice(20261223), at = new Object3D(), color = new Color();
  const amber = new MeshPhysicalMaterial({ roughness: 0.5, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.25, emissive: 0x2a1602, emissiveIntensity: 0.4, envMapIntensity: 0.45 });
  bench.disposables.push(amber);
  const shapes = [1, 2, 3].map(grain);
  const total = LAYERS.reduce((sum, [, count]) => sum + count, 0);
  const heaps = shapes.map((shape) => { bench.disposables.push(shape); const heap = new InstancedMesh(shape, amber, Math.ceil(total / shapes.length)); boat.add(heap); bench.disposables.push(heap); return heap; });
  heaps.forEach((heap, k) => { heap.count = Math.ceil((total - k) / heaps.length); });
  let n = 0;
  for (const [down, count] of LAYERS) for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1, edge = hull(0, 1 - down / DEEP).x - 0.2, wide = hull(Math.PI / 2, 1 - down / DEEP).z - 0.13;
    const x = HINGE * 0.7 + (edge - HINGE * 0.7) * roll() ** 0.9, size = 0.032 + 0.04 * roll();
    const z = (roll() * 2 - 1) * wide * Math.sqrt(Math.max(0, 1 - (x / edge) ** 2));
    at.position.set(side * x, -down + (roll() - 0.5) * 0.07, z);
    at.rotation.set(roll() * 6, roll() * 6, roll() * 6); at.scale.set(size, size * (0.7 + roll() * 0.4), size * (0.8 + roll() * 0.5)); at.updateMatrix();
    const heap = heaps[n % heaps.length], place = Math.floor(n / heaps.length);
    heap.setMatrixAt(place, at.matrix); heap.setColorAt(place, color.set(TONES[Math.floor(roll() * TONES.length)])); n++;
  }
}

// Ինչ է անում այս ֆայլը. տապանակի մեջ լցնում է խունկը, որ կափարիչները բացելիս երևա. կանչում է incense-boat.ts-ը։
