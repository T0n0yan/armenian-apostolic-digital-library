import { BackSide, BufferAttribute, CircleGeometry, ExtrudeGeometry, RepeatWrapping, Shape, Vector2, DoubleSide, FrontSide, Mesh, MeshStandardMaterial,
  SphereGeometry } from "three";
import type { Bench } from "./bench";
import { tubeGeometry, shapeJugLip, rimBead } from "./jug";
import { silverRoom } from "./silver";
import { cupInside, latheGeometry } from "./lathe-geometry";
import { flatPiece, contactShadow } from "./pieces";
import { type Lathe, HEIGHT } from "./types";

export async function buildLathe(bench: Bench, data: Lathe, tone: "silver" | "gold") {
  const { root, disposables, photoMaterial, loadTexture } = bench;
  const texture = await loadTexture(data.tile ?? data.tex);
  if (data.tile) texture.wrapS = RepeatWrapping;
  const allRows = data.parts.flat();
  const bottom = Math.max(...allRows.map((row) => row[0]));
  const top = Math.min(...allRows.map((row) => row[0]), ...data.flats.map((f) => f[1]));
  const scale = HEIGHT / (bottom - top);
  // Սափորը շատ փայլուն էր (սպիտակ). ավելի զուսպ արտացոլում։
  // cutout՝ ծակոտկեն պատեր (նկարի alpha-ի անցքերը իսկապես բաց են)։
  const cut = data.cutout ? { alphaTest: 0.5 } : {};
  const material = photoMaterial(texture, data.handle || data.handleTubes ? { side: FrontSide, envMapIntensity: 0.45, metalness: 0.3, roughness: 0.5, bumpScale: 2 } : { side: FrontSide, ...cut });
  // Ներսը (բաց ամանի, խնկամանի ներսը)՝ մաքուր մուգ մետաղ, ոչ թե լուսանկարի ձգված հայելին։
  // Սկիհի ներսը ոսկեզօծ է (ինչպես վերևի տեսքի լուսանկարում)։
  const inner = data.inside === "gold"
    ? new MeshStandardMaterial({ color: 0xd9b45c, metalness: 1, roughness: 0.3, envMapIntensity: 1.15, side: BackSide })
    : new MeshStandardMaterial({ color: tone === "gold" ? 0x6e5a36 : 0x77736d, metalness: 0.85, roughness: 0.5, envMapIntensity: 0.6, side: BackSide, ...(data.cutout ? { map: texture, ...cut } : {}) });
  disposables.push(inner);
  // openParts՝ միայն այդ մասերի վերևն է բաց (բուրվառի ամանը, որ կափարիչը բացելիս ածուխը երևա)։
  const meshes = data.parts.map((rows, i) => {
    const wrap = data.tile ? { ...data.wrap, tile: true } : data.mirror ? { ...data.wrap, mirror: data.mirror } : data.wrap;
    const geometry = latheGeometry(rows, data.axis, data.w, data.h, scale, bottom, bench.segs(160), wrap, data.open || data.openParts?.includes(i), data.hollowParts?.includes(i), data.facets);
    if (data.lip && i === 0) {
      const rim = shapeJugLip(geometry, data.lip, rows, data.axis, data.w, data.h, scale, bottom, bench.segs(160));
      const bead = rimBead(rim, data.lip.bead * scale, data.axis, data.w, data.h, data.lip.plain + 20);
      disposables.push(bead);
      root.add(new Mesh(bead, material));
    }
    const mesh = new Mesh(geometry, material);
    // Սկիհ. ներսն իր հատակն ունի, այլապես երևում է ոտքի միջով մինչև տակը
    const inside = data.floor ? latheGeometry(cupInside(rows, data.floor), data.axis, data.w, data.h, scale, bottom, bench.segs(160), undefined, true, true) : geometry;
    mesh.add(new Mesh(inside, inner));
    disposables.push(geometry, inside);
    root.add(mesh);
    return mesh;
  });
  // Սափորի բռնակը՝ նկարի եզրագծից ծավալային (extrude) կտոր, մակերեսը՝ նույն լուսանկարը։
  if (data.handle?.length) {
    const shape = new Shape(data.handle.map(([x, y]) => new Vector2((x - data.axis) * scale, (bottom - y) * scale)));
    const depth = (data.handleThick ?? 40) * scale * 0.55;
    const geometry = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: depth * 0.35, bevelSize: depth * 0.2, bevelSegments: 4, curveSegments: 1 });
    geometry.translate(0, 0, -depth / 2);
    const p = geometry.attributes.position as BufferAttribute, uv = geometry.attributes.uv as BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) / scale + data.axis) / data.w, 1 - (bottom - p.getY(i) / scale) / data.h);
    geometry.computeVertexNormals();
    disposables.push(geometry);
    root.add(new Mesh(geometry, photoMaterial(texture, { bumpScale: 0.8, envMapIntensity: 0.5 })));
  }
  if (data.handleTubes?.length) {
    // Մաքուր արծաթ, ոչ թե լուսանկարից. նկարի լույսն ու ստվերը բարակ կանթի վրա ալիքներ էին դառնում
    const handleMaterial = new MeshStandardMaterial({ color: 0xdedbd4, metalness: 1, roughness: 0.24, envMap: silverRoom(), envMapIntensity: 0.8 });
    disposables.push(handleMaterial, handleMaterial.envMap!);
    const pieces = [
      ...data.handleTubes.map((points) => tubeGeometry(points, data.axis, scale, bottom)),
      ...(data.handleBalls ?? []).map(([x, y, r]) => new SphereGeometry(r * scale, 32, 20).translate((x - data.axis) * scale, (bottom - y) * scale, 0)),
    ];
    for (const geometry of pieces) { disposables.push(geometry); root.add(new Mesh(geometry, handleMaterial)); }
  }
  const flatMaterial = photoMaterial(texture, { side: DoubleSide, alphaTest: 0.5, bumpScale: 0.6 });
  const flats = data.flats.map((rect) => {
    const mesh = flatPiece(texture, rect, data.w, data.h, scale, bottom, data.axis, flatMaterial);
    disposables.push(mesh.geometry);
    root.add(mesh);
    return mesh;
  });
  // Տակը՝ ներքևի տեսքի լուսանկարից (երևում է, երբ իրը շրջում են)։
  if (data.bottom) {
    const last = data.parts[data.parts.length - 1].at(-1)!;
    const under = new Mesh(new CircleGeometry(last[1] * scale * 1.01, 96), photoMaterial(await loadTexture(data.bottom), { bumpScale: 0.6, side: FrontSide }));
    under.rotation.x = Math.PI / 2;
    under.position.y = (bottom - last[0]) * scale - 0.002;
    disposables.push(under.geometry);
    root.add(under);
  }
  const maxR = Math.max(...allRows.map((row) => row[1])) * scale;
  root.add(contactShadow(maxR * 1.5));
  void tone;
  return { scale, bottom, top, meshes, flats, maxR, inner, texture };
}

// Ինչ է անում այս ֆայլը. կլոր առարկաները (սկիհ, աշտանակ, փարչ, խնկանոց, բուրվառի մարմինը). կանչում են build.ts-ը և censer.ts-ը։
