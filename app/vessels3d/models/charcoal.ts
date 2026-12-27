import { BufferAttribute, BufferGeometry, CircleGeometry, IcosahedronGeometry, LatheGeometry, PointLight, Vector2, DoubleSide, Group, Mesh,
  MeshPhysicalMaterial, MeshStandardMaterial, Object3D, SphereGeometry, Vector3 } from "three";
import type { Bench } from "./bench";
import { speckTexture } from "./pieces";
import { incenseSmoke } from "./smoke";
import { type Lathe, HEIGHT } from "./types";

/**
 * Կլոր սև ածուխ (անթափանց), վերևում թեթև փոսիկով, վրան խունկ՝ սև հալված խեժ և բաց դեղնավուն կնդրուկ։
 * Վերադարձնում է ածուխը (դիրքը դնում է կանչողը), խնկի խումբը և ծխի կետերը (ամեն կտորից՝ իր ծուխը)։
 */
function charcoal(bench: Bench, rT: number, hT: number) {
  const { disposables, tick } = bench;
  // Կետերը՝ ներքևից վերև, որ մակերեսը դուրս նայի (հակառակ դեպքում ածուխը ներսից էր երևում՝ «թափանցիկ»)։
  const profile = [[0.001, 0], [rT * 0.9, 0], [rT * 1.0, hT * 0.08], [rT * 1.03, hT * 0.5], [rT * 1.0, hT * 0.9], [rT * 0.93, hT], [rT * 0.75, hT * 0.93], [rT * 0.4, hT * 0.82], [0.001, hT * 0.8]].map(([x, y]) => new Vector2(x, y));
  const tabletG = new LatheGeometry(profile, 72);
  // Մակերեսի աննշան անհարթություն, որ չնմանվի հարթ գլանի։
  {
    const p = tabletG.attributes.position as BufferAttribute;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      const f = 1 + 0.025 * Math.sin(x * 61 + z * 37) * Math.cos(z * 53 - y * 29) + 0.012 * Math.sin(x * 140 + z * 120);
      p.setXYZ(j, x * f, y * (1 + 0.04 * Math.sin(x * 47 - z * 31)), z * f);
    }
    tabletG.computeVertexNormals();
  }
  const tabletM = new MeshStandardMaterial({ map: speckTexture(bench, "#0b0a09", "#3b3835", "#020202", 900), roughness: 0.96, metalness: 0, transparent: false, opacity: 1 });
  disposables.push(tabletG, tabletM);
  const tablet = new Mesh(tabletG, tabletM);
  // Խունկ ածուխի վրա՝ սև հալված խեժ և սաթագույն հատիկներ. ամեն հատիկից իր ծուխն է բարձրանում։
  const dish = new Group();
  dish.position.set(0, hT * 0.8, 0);
  tablet.add(dish);
  // Հալված խեժ՝ սև, թեթև փայլով. կնդրուկի (ладан) հատիկներ՝ բաց դեղնավուն, անկանոն ձևի, կիսաթափանցիկ տեսքով։
  const tarM = new MeshPhysicalMaterial({ color: 0x1e140c, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.15 });
  const amberM = new MeshPhysicalMaterial({ color: 0xe2bb62, roughness: 0.55, metalness: 0, sheen: 0.4, sheenColor: 0xfff0c0, emissive: 0x4a3008, emissiveIntensity: 0.35 });
  disposables.push(tarM, amberM);
  /** Անկանոն կտոր (քար/խեժ)՝ գունդ, որի մակերեսը ձևափոխված է ալիքներով։ */
  const chunk = (k: number, rough: number) => {
    const g = new IcosahedronGeometry(1, 3);
    const p = g.attributes.position as BufferAttribute;
    const a = k * 1.7, b = k * 2.9, c = k * 0.7;
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      const f = 1 + rough * (0.5 * Math.sin(x * 2.1 + a) * Math.cos(y * 1.7 + b) + 0.3 * Math.sin(z * 3.3 + c + x) + 0.2 * Math.sin((x + y + z) * 5 + a));
      p.setXYZ(j, x * f, y * f, z * f);
    }
    g.computeVertexNormals();
    disposables.push(g);
    return g;
  };
  // [անկյուն, հեռավորություն (rT-ի մասով), չափ, կնդրուկ է?]. կույտ՝ ածուխի մեջտեղում։
  const pieces: [number, number, number, boolean][] = [
    [0.2, 0.05, 0.27, false], [2.3, 0.3, 0.22, false], [4.2, 0.28, 0.2, false],
    [1.2, 0.42, 0.13, true], [3.3, 0.45, 0.12, true], [5.4, 0.4, 0.11, true], [0.6, 0.22, 0.1, true],
  ];
  const vents: { obj: Object3D; strength: number }[] = [];
  pieces.forEach(([a, d, s, amber], k) => {
    const m = new Mesh(chunk(k + 1, amber ? 0.35 : 0.22), amber ? amberM : tarM);
    m.rotation.set(k * 1.7, k * 2.3, k * 0.9);
    // Հալված խեժը տափակ է (ածուխի վրա հալվել է), կնդրուկը՝ կլորավուն։
    m.scale.set(rT * s * 1.9, rT * s * (amber ? 1.3 : 0.8), rT * s * 1.7);
    m.position.set(Math.cos(a) * d * rT, rT * s * (amber ? 0.75 : 0.35), Math.sin(a) * d * rT);
    dish.add(m);
    // Ծխի կետը՝ հատիկի գագաթին։ Մեծ հատիկը՝ ավելի շատ ծուխ։
    const vent = new Object3D();
    vent.position.set(m.position.x, m.position.y + rT * s * 0.7, m.position.z);
    dish.add(vent);
    vents.push({ obj: vent, strength: (amber ? 0.4 : 0.55) + s * 1.6 });
  });
  // Աղոտ շիկացում ածուխի տակից (կարմիր լույս մոխրի վրա)։
  const glow = new PointLight(0xff6a2a, 0.1, rT * 5.5, 2);
  glow.position.set(0, -hT * 0.2, 0);
  tablet.add(glow);
  tick.push((t) => { glow.intensity = 0.08 + 0.04 * Math.sin(t * 2.3) * Math.sin(t * 3.7 + 1); });
  return { tablet, dish, vents };
}

/** Բուրվառի ամանում՝ մոխիր և նույն կոկիկ կլոր սև ածուխը խնկով, ինչ խնկամանում։ Վերադարձնում է ծխի կետերը։ */
export function censerCoal(bench: Bench, group: Group, y: number, radius: number) {
  const { disposables } = bench;
  const ashG = new CircleGeometry(radius, 48);
  const ashM = new MeshStandardMaterial({ map: speckTexture(bench, "#45413d", "#6e6a64", "#262422"), roughness: 1, metalness: 0 });
  disposables.push(ashG, ashM);
  const ash = new Mesh(ashG, ashM);
  ash.rotation.x = -Math.PI / 2; ash.position.y = y;
  group.add(ash);
  // Կոկիկ, տափակ կլոր հաբ (իրական ածուխի համամասնությամբ)՝ մի քիչ նստած մոխրի մեջ։
  const rT = radius * 0.34, hT = radius * 0.13;
  const { tablet, vents } = charcoal(bench, rT, hT);
  tablet.position.set(0, y - hT * 0.12, 0);
  tablet.rotation.y = 0.4;
  group.add(tablet);
  return vents;
}

/**
 * Խնկաման՝ ինչպես իրականում. եզրից մի քիչ ներքև մոխիր, վրան կլոր ածուխ (վերևում փոսիկով),
 * փոսիկում խունկ (սաթագույն հատիկներ և սև հալված խեժ), աղոտ շիկացում և մեկ բարակ ծխի սյուն։
 */
export function fillIncenseCup(bench: Bench, data: Lathe, scale: number, bottom: number) {
  const { root, disposables } = bench;
  const rows = data.parts[0];
  const rimY = (rows.find((r, k) => k + 3 < rows.length && r[1] >= rows[k + 3][1] * 0.95) ?? rows[0])[0];
  const depth = rows[rows.length - 1][0] - rimY;
  const level = rimY + depth * 0.07;
  const at = (y: number) => rows.reduce((b, r) => (Math.abs(r[0] - y) < Math.abs(b[0] - y) ? r : b), rows[0]);
  const R = at(level)[1] * scale * 0.97;
  const y0 = (bottom - level) * scale;
  const cup = new Group();
  // Մոխիր՝ անհարթ, մեջտեղում մի քիչ բարձր։
  const rings = 22, segs = 72, pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= segs; j++) {
    const r = (i / rings) * R, a = (j / segs) * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const lump = 0.012 * Math.sin(x * 41 + z * 23) * Math.cos(z * 37 - x * 11) + 0.008 * Math.sin(x * 97 + z * 71);
    pos.push(x, y0 + (1 - (r / R) ** 2) * R * 0.08 + lump * R * 3, z);
    uv.push(x / (2 * R) + 0.5, z / (2 * R) + 0.5);
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a0 = i * (segs + 1) + j, b0 = a0 + 1, c0 = a0 + segs + 1, d0 = c0 + 1;
    index.push(a0, c0, b0, b0, c0, d0);
  }
  const ashG = new BufferGeometry();
  ashG.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  ashG.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  ashG.setIndex(index); ashG.computeVertexNormals();
  const ashM = new MeshStandardMaterial({ map: speckTexture(bench, "#45413d", "#6e6a64", "#262422"), roughness: 1, metalness: 0, side: DoubleSide });
  disposables.push(ashG, ashM);
  cup.add(new Mesh(ashG, ashM));
  // Մոխրի փշրված կտորներ։
  const chunkM = new MeshStandardMaterial({ map: speckTexture(bench, "#5e5a55", "#86817a", "#3c3935"), roughness: 1, metalness: 0, flatShading: true });
  disposables.push(chunkM);
  for (let i = 0; i < 5; i++) {
    const g = new IcosahedronGeometry(1, 1);
    disposables.push(g);
    const m = new Mesh(g, chunkM);
    const a = Math.random() * Math.PI * 2, d = R * (0.45 + Math.random() * 0.35);
    m.scale.set(R * (0.12 + Math.random() * 0.1), R * 0.05, R * (0.1 + Math.random() * 0.08));
    m.position.set(Math.cos(a) * d, y0 + R * 0.04, Math.sin(a) * d);
    m.rotation.set(Math.random() * 0.5, Math.random() * 6, Math.random() * 0.5);
    cup.add(m);
  }
  // Կլոր սև ածուխ, մի քիչ բարձր՝ մոխրի կույտի վրա, գագաթը եզրից վեր (ինչպես լուսանկարում)։
  const rT = R * 0.44, hT = R * 0.26;
  const { tablet, dish, vents } = charcoal(bench, rT, hT);
  tablet.position.set(-R * 0.06, y0 + R * 0.15, R * 0.03);
  tablet.rotation.set(0.06, 0.4, -0.05);
  cup.add(tablet);
  // Մոխրի կույտ ածուխի տակ։
  const moundG = new SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const mound = new Mesh(moundG, ashM);
  disposables.push(moundG);
  mound.scale.set(rT * 1.25, R * 0.13, rT * 1.25);
  mound.position.set(tablet.position.x, y0, tablet.position.z);
  cup.add(mound);
  root.add(cup);
  // Ծուխը՝ հեղուկի սիմուլյացիա (եթե սարքը թույլ չի տալիս՝ հին ժապավենային ծուխը)։
  const wpos = vents.map(() => new Vector3());
  const cupWidth = 2 * Math.max(...rows.map((r) => r[1])) * scale;
  // Սյան հաստությունը ներքևում՝ բաժակի լայնության ~6%-ը (ինչպես տեսանյութում)։
  const list = () => vents.map((v, i) => ({ at: v.obj.getWorldPosition(wpos[i]), strength: v.strength, radius: cupWidth * (0.022 + 0.012 * v.strength) }));
  root.updateMatrixWorld(true);
  const top = new Vector3(); dish.getWorldPosition(top);
  incenseSmoke(bench, new Vector3(top.x, top.y - rT * 0.05, top.z), cupWidth * 3, HEIGHT * 1.5, list);
}

// Ինչ է անում այս ֆայլը. ածուխը, մոխիրն ու խունկը. կանչում են censer.ts-ը և build.ts-ը։
