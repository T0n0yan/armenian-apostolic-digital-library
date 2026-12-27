// Խունկի հատիկները տապանակի մեջ. անկանոն ձևի, սաթի գույնի կտորներ՝ լցված պատից պատ։
import { CircleGeometry, Color, IcosahedronGeometry, InstancedMesh, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, type BufferAttribute, type Group } from "three";
import type { Bench } from "./bench";
import { DEEP, hull } from "./incense-boat-shape";

const TONES = [0xa86a1c, 0x8a5012, 0xbd8430, 0x6e3d0c, 0xc79a4c, 0x99601a];
/** Շերտերը՝ եզրից որքան ցած և քանի հատիկ։ Լցված է ամբողջ անոթը՝ նաև մեջտեղի թիթեղի տակ. կողքից այն երևում է։ */
const LAYERS = [[0.33, 900], [0.25, 1400], [0.18, 1400]] as const;
/** Հատիկների տակի լիքը շերտը (եզրից ցած), որ արանքներից դատարկ հատակ չերևա։ */
const FLOOR = 0.34;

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
  const bed = new CircleGeometry(1, 96).rotateX(-Math.PI / 2), soil = new MeshStandardMaterial({ color: 0x5a3410, roughness: 0.9, metalness: 0 });
  bench.disposables.push(bed, soil);
  const under = new Mesh(bed, soil), low = 1 - FLOOR / DEEP;
  under.position.y = -FLOOR; under.scale.set(hull(0, low, 0.03).x, 1, hull(Math.PI / 2, low, 0.03).z); boat.add(under);
  const total = LAYERS.reduce((sum, [, count]) => sum + count, 0);
  const heaps = shapes.map((shape) => { bench.disposables.push(shape); const heap = new InstancedMesh(shape, amber, Math.ceil(total / shapes.length)); boat.add(heap); bench.disposables.push(heap); return heap; });
  heaps.forEach((heap, k) => { heap.count = Math.ceil((total - k) / heaps.length); });
  let n = 0;
  for (const [down, count] of LAYERS) for (let i = 0; i < count; i++) {
    const size = 0.032 + 0.04 * roll(), y = -down + (roll() - 0.5) * 0.07;
    // Պատի ներսի եզրը հենց այս խորության վրա. հատիկը հասնում է մինչև պատը, բայց դուրս չի գալիս
    const s = 1 + (y - size) / DEEP, turn = roll() * Math.PI * 2, far = Math.sqrt(roll());
    const long = hull(0, s, 0.035).x - size * 1.25, wide = hull(Math.PI / 2, s, 0.035).z - size * 1.25;
    at.position.set(Math.cos(turn) * long * far, y, Math.sin(turn) * wide * far);
    at.rotation.set(roll() * 6, roll() * 6, roll() * 6); at.scale.set(size, size * (0.7 + roll() * 0.4), size * (0.8 + roll() * 0.5)); at.updateMatrix();
    const heap = heaps[n % heaps.length], place = Math.floor(n / heaps.length);
    heap.setMatrixAt(place, at.matrix); heap.setColorAt(place, color.set(TONES[Math.floor(roll() * TONES.length)])); n++;
  }
}

// Ինչ է անում այս ֆայլը. տապանակի մեջ լցնում է խունկը, որ կափարիչները բացելիս երևա. կանչում է incense-boat.ts-ը։
