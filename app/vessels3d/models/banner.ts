import { BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, ExtrudeGeometry, LatheGeometry, RepeatWrapping, Shape,
  Vector2, DoubleSide, FrontSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry, SRGBColorSpace, Vector3,
  CatmullRomCurve3, TubeGeometry, type Material, type Texture } from "three";
import type { Bench } from "./bench";
import { type Banner, POLE_Z, HEIGHT } from "./types";

export async function buildBanner(bench: Bench, data: Banner) {
  const { controls, root, disposables, tick, loadTexture, fit } = bench;
  // Խաչվառ. կտորը՝ նկարից (առջևը՝ պատկերով, հետևը՝ մաքուր թավիշ եզրաթելով), մնացածը՝ իսկական 3D
  // (փայտե ձող, պղնձե գլխիկ և խաչ կամ փայտե գնդիկ, պարաններ, հորիզոնական ձող՝ ծայրերի գնդիկներով, թավշյա փաթույթ, ծոպեր)։
  // Չափերը՝ առջևի նկարի պիքսելներով. x՝ ձողի առանցքից, y՝ կտորի ներքևից։
  const [bx0, by0, bx1, by1] = data.box, [px, pr, ptop] = data.pole;
  const top = data.cross ? Math.min(...data.cross.map((p) => p[1])) : data.ballTop![1] - data.ballTop![2];
  const s = (HEIGHT * 1.2) / (by1 - top);
  const X = (x: number) => (x - px) * s, Y = (y: number) => (by1 - y) * s;
  const [texture, backTexture] = await Promise.all([loadTexture(data.tex), loadTexture(data.back)]);
  const brass = new MeshStandardMaterial({ color: 0xb8924f, metalness: 1, roughness: 0.34, envMapIntensity: 1.05 });
  // փայտ՝ նուրբ երկայնական շերտերով (կանվասից)
  const grain = document.createElement("canvas"); grain.width = 128; grain.height = 8;
  const gctx = grain.getContext("2d")!;
  for (let i = 0; i < 128; i++) { const l = 30 + Math.sin(i * 0.7) * 4 + Math.sin(i * 2.3) * 3 + (i % 9 === 0 ? -5 : 0); gctx.fillStyle = `hsl(22, 48%, ${l}%)`; gctx.fillRect(i, 0, 1, 8); }
  const grainTex = new CanvasTexture(grain); grainTex.colorSpace = SRGBColorSpace;
  const wood = new MeshStandardMaterial({ map: grainTex, roughness: 0.45, metalness: 0.05, envMapIntensity: 0.5 });
  // պարան՝ ոլորված (շեղ շերտեր)
  const twist = document.createElement("canvas"); twist.width = twist.height = 32;
  const tctx = twist.getContext("2d")!; tctx.fillStyle = "#c9ab6c"; tctx.fillRect(0, 0, 32, 32);
  tctx.strokeStyle = "#8a6d38"; tctx.lineWidth = 3; for (let k = -32; k < 64; k += 11) { tctx.beginPath(); tctx.moveTo(k, 0); tctx.lineTo(k + 32, 32); tctx.stroke(); }
  const twistTex = new CanvasTexture(twist); twistTex.colorSpace = SRGBColorSpace; twistTex.wrapS = twistTex.wrapT = RepeatWrapping;
  const rope = new MeshStandardMaterial({ map: twistTex, roughness: 0.75, metalness: 0.15 });
  // ծոպի թելեր (ուղղահայաց գծեր)
  const yarnC = document.createElement("canvas"); yarnC.width = 64; yarnC.height = 4;
  const yctx = yarnC.getContext("2d")!; for (let i = 0; i < 64; i++) { yctx.fillStyle = `hsl(41, 60%, ${44 + ((i * 37) % 11) - 6}%)`; yctx.fillRect(i, 0, 1, 4); }
  const yarnTex = new CanvasTexture(yarnC); yarnTex.colorSpace = SRGBColorSpace; yarnTex.wrapS = RepeatWrapping; yarnTex.repeat.set(6, 1);
  const yarn = new MeshStandardMaterial({ map: yarnTex, roughness: 0.8, metalness: 0.1, side: DoubleSide });
  disposables.push(brass, wood, grainTex, rope, twistTex, yarn, yarnTex);
  const rodMat = data.wood ? wood : brass;
  const add = (g: BufferGeometry, m: Material) => { disposables.push(g); const mesh = new Mesh(g, m); root.add(mesh); return mesh; };

  // Կտոր՝ ծածանվող։
  const width = (bx1 - bx0) * s, clothH = (by1 - by0) * s;
  const cols = 48, rowsN = 72;
  const geometry = new PlaneGeometry(width, clothH, cols, rowsN);
  const base = (geometry.attributes.position as BufferAttribute).array.slice() as Float32Array;
  disposables.push(geometry);
  // Նկարը պիտի երևա այնպես, ինչպես կա. իր գույնը՝ ներսից (emissive), լույսը միայն ծալքերն է ցույց տալիս (տիրոջ խնդրանք, 2026-12-24)
  const picture = (map: Texture) => ({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.58, color: 0x5c5c5c });
  const velvet = new MeshPhysicalMaterial({ ...picture(texture), alphaTest: 0.5, roughness: 0.95, metalness: 0, sheen: 0.12, sheenRoughness: 0.7, sheenColor: new Color(0x5a0e18), specularIntensity: 0.25, side: FrontSide, envMapIntensity: 0.12, toneMapped: false });
  const backside = new MeshPhysicalMaterial({ ...picture(backTexture), alphaTest: 0.5, roughness: 0.95, sheen: 0.12, sheenRoughness: 0.7, sheenColor: new Color(0x5a0e18), specularIntensity: 0.25, side: BackSide, envMapIntensity: 0.12, toneMapped: false });
  disposables.push(velvet, backside);
  const cloth = new Group();
  cloth.add(new Mesh(geometry, velvet), new Mesh(geometry, backside));
  cloth.position.set(X((bx0 + bx1) / 2), clothH / 2, 0);
  root.add(cloth);

  // Հորիզոնական ձող (կտորի առջևում, փայտե ձողից առաջ) և թավշյա փաթույթը նրա շուրջ։
  const [ry, rr, tip0, tip1] = data.rod, [s0, s1] = data.sleeve;
  const sx0 = bx0 + 22, sx1 = bx1 - 22, sr = ((s1 - s0) / 2) * s, sy = (s0 + s1) / 2;
  const sleeve = new CylinderGeometry(sr, sr, (sx1 - sx0) * s, 40, 1);
  sleeve.rotateZ(Math.PI / 2); sleeve.translate(X((sx0 + sx1) / 2), Y(sy), 0);
  { // մակերեսը՝ առջևի նկարից (առջևից ուղիղ նախագծված)
    const p = sleeve.attributes.position as BufferAttribute, uv = sleeve.attributes.uv as BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / s + px - bx0) / (bx1 - bx0), 1 - (by1 - p.getY(i) / s - by0) / (by1 - by0));
  }
  add(sleeve, new MeshPhysicalMaterial({ ...picture(texture), roughness: 0.95, sheen: 0.12, sheenRoughness: 0.7, sheenColor: new Color(0x5a0e18), specularIntensity: 0.25, envMapIntensity: 0.12, toneMapped: false }));
  disposables.push((root.children.at(-1) as Mesh).material as Material);
  const rodG = new CylinderGeometry(rr * s, rr * s, (tip1 - tip0 - data.ball * 3) * s, 20);
  rodG.rotateZ(Math.PI / 2); rodG.translate(X((tip0 + tip1) / 2), Y(ry), 0);
  add(rodG, rodMat);
  // ծայրերի գնդիկներ՝ պտտման մարմին ձողի առանցքով (պրոֆիլը՝ նկարի պես)
  const b = data.ball, R = rr;
  const prof = data.knob === "ball"
    ? [[0, 0], [R * 1.45, 0], [R * 1.45, R * 1.3], [R * 1.05, R * 1.5], [R, R * 2.2], [b * 0.55, R * 2.2 + b * 0.25], [b, R * 2.2 + b], [b * 0.55, R * 2.2 + b * 1.75], [b * 0.38, R * 2.2 + b * 2], [b * 0.42, R * 2.2 + b * 2.25], [0, R * 2.2 + b * 2.35]]
    : [[0, 0], [R * 1.4, 0], [R * 1.4, R * 1.2], [R * 1.15, R * 1.4], [R * 1.15, R * 4.2], [R * 1.6, R * 4.6], [R * 1.6, R * 5.4], [R * 1.1, R * 5.8], [R * 0.9, R * 6.6], [R * 0.4, R * 7], [0, R * 7.05]];
  const knobLen = prof[prof.length - 1][1];
  for (const dir of [-1, 1]) {
    const g = new LatheGeometry(prof.map(([r, a]) => new Vector2(r * s, a * s)), 32);
    g.rotateZ(dir < 0 ? Math.PI / 2 : -Math.PI / 2);
    g.translate(X(dir < 0 ? tip0 + knobLen : tip1 - knobLen), Y(ry), 0);
    add(g, rodMat);
  }

  // Փայտե ձողը (կտորի ետևում)։
  const poleBottom = -0.55, poleTop = Y(ptop);
  const poleG = new CylinderGeometry(pr * s, pr * s * 1.06, poleTop - poleBottom, 24);
  poleG.translate(0, (poleTop + poleBottom) / 2, -POLE_Z);
  add(poleG, wood);
  // Գլխիկ (պղինձ կամ փայտ)՝ պտտման մարմին ձողի վրա։
  const capPts = [...data.cap].reverse().map(([y, r]) => new Vector2(r * s, Y(y)));
  capPts.unshift(new Vector2(0, capPts[0].y)); capPts.push(new Vector2(0, capPts[capPts.length - 1].y));
  const capG = new LatheGeometry(capPts, 32); capG.translate(0, 0, -POLE_Z);
  add(capG, data.wood ? wood : brass);
  if (data.cross) {
    // Խաչը՝ նկարի եզրագծից ծավալային (երկու կողմից նույնը)։
    const shape = new Shape(data.cross.map(([x, y]) => new Vector2(X(x), Y(y))));
    const depth = 9 * s;
    const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.35, bevelSize: 1.6 * s, bevelSegments: 3, curveSegments: 2 });
    g.translate(0, 0, -POLE_Z - depth / 2);
    // առջևն ու հետևը՝ նկարի խաչը (նախշերով), կողերը՝ պղինձ
    const [cx0, cy0, cx1, cy1] = data.crossBox!, p = g.attributes.position as BufferAttribute, uv = g.attributes.uv as BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / s + px - cx0) / (cx1 - cx0), 1 - (by1 - p.getY(i) / s - cy0) / (cy1 - cy0));
    const crossTex = await loadTexture(data.crossTex!);
    const crossMat = new MeshStandardMaterial({ map: crossTex, color: 0xfff0d0, metalness: 0.6, roughness: 0.4, envMapIntensity: 1 });
    disposables.push(crossMat);
    add(g, crossMat);
  }
  if (data.ballTop) {
    const [, by, br] = data.ballTop;
    const g = new SphereGeometry(br * s, 32, 20); g.translate(0, Y(by), -POLE_Z);
    add(g, wood);
  }

  // Պարաններ՝ գլխիկից դեպի ձողի ծայրերը (թեթև կախվածքով)։
  const [[ax, ay], [rx, rry]] = data.rope;
  for (const dir of [-1, 1]) {
    const a = new Vector3(dir * Math.abs(X(ax)) || 0, Y(ay), -POLE_Z + pr * s * 0.6);
    const e = new Vector3(dir * Math.abs(X(rx)), Y(rry), 0);
    const mid = a.clone().lerp(e, 0.5); mid.y -= 0.012;
    const curve = new CatmullRomCurve3([a, mid, e]);
    const g = new TubeGeometry(curve, 48, Math.max(2.2 * s, 0.0035), 8, false);
    const uv = g.attributes.uv as BufferAttribute;
    const len = curve.getLength() / (6 * s);
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len);
    add(g, rope);
  }
  // Ծոպեր (Նարեկացի)՝ լարով կախված ձողի ծայրերից։
  for (const [tx, t0, th, t1] of data.tassels ?? []) {
    const cord = new CylinderGeometry(2 * s, 2 * s, (th - t0) * s, 8); cord.translate(X(tx), Y((t0 + th) / 2), 0);
    add(cord, rope);
    const L = t1 - th;
    const pts = [[0, 0], [9, 2], [13, 9], [12, 16], [8, 20], [9, 24], [13, 30], [22, L * 0.6], [30, L - 4], [26, L], [0, L]].map(([r, d]) => new Vector2(r * s, Y(th) - d * s + 12 * s));
    const g = new LatheGeometry(pts.reverse(), 28); g.translate(X(tx), 0, 0);
    add(g, yarn);
  }
  root.position.y = 0.5;

  // Ծածանում. մշտական թեթև քամի + պտտելիս ճոճում (զսպանակ)։
  const pos = geometry.attributes.position as BufferAttribute;
  let lastAz = controls.getAzimuthalAngle(), swing = 0, vel = 0;
  tick.push((t, dt) => {
    const az = controls.getAzimuthalAngle();
    let d = az - lastAz; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
    lastAz = az;
    vel += d * 6;
    vel += -swing * 26 * dt; vel *= Math.exp(-2.2 * dt); swing += vel * dt * 3;
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1];
      const depth = Math.min(1, Math.max(0, (clothH / 2 - y) / clothH)); // 0 վերևում, 1 ներքևում
      // փաթույթի տակից է սկսում շարժվել
      const k = Math.pow(Math.max(0, (depth * clothH - sr * 1.2) / (clothH - sr * 1.2)), 1.25);
      const wave = Math.sin(x * 5.5 + t * 1.6 + y * 1.3) * 0.02 + Math.sin(y * 4.2 - t * 1.1) * 0.014 + Math.sin(x * 11 - t * 2.3) * 0.005;
      // Կտորը երբեք չպետք է անցնի փայտի ետևը (փայտը՝ -POLE_Z-ում)։
      const z = k * (wave + swing * 0.5 * (0.7 + 0.3 * Math.sin(x * 3 + y * 2)));
      pos.setZ(i, Math.max(z, -POLE_Z + pr * s + 0.02));
      pos.setX(i, x + k * swing * 0.06);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  });
  // Միայն կողքով պտտել (հետևը տեսնելու համար), վեր-վար՝ գրեթե ոչ։
  controls.minPolarAngle = Math.PI / 2 - 0.12;
  controls.maxPolarAngle = Math.PI / 2 + 0.08;
  controls.autoRotateSpeed = 0.7;
  const total = (by1 - top) * s;
  bench.target = new Vector3(0, 0.5 + total / 2 - 0.05, 0);
  bench.distance = fit(total * 1.05, (tip1 - tip0) * s);
}

// Ինչ է անում այս ֆայլը. խաչվառները՝ ծածանվող կտորով. կանչում է build.ts-ը։
