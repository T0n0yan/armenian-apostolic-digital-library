// Ծանր մոդելը → թեթև. քիչ եռանկյուն, փոքր նկարներ, meshopt սեղմում։ Տես README.md-ը։
//   node slim.mjs <work> <out> [id:եռանկյուններ:նկարի չափ …]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, flatten, join, meshopt, palette, prune, textureCompress, weld } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { statSync } from "node:fs";
import sharp from "sharp";

const [work, out, ...only] = process.argv.slice(2);
const LIST = only.length ? only : ["skih2:2600", "kshots:2600", "ashtanak:3000", "burvar:4000", "grakal:2600", "aghavni:6000:160"];
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const parts = (doc) => doc.getRoot().listMeshes().flatMap((mesh) => mesh.listPrimitives());
const count = (doc) => parts(doc).reduce((sum, part) => sum + part.getIndices().getCount() / 3, 0);

/** Կտրտված մասերում հանում ենք նորմալները, որ weld-ը կետերը միացնի (հետո՝ smooth)։ */
const loosen = (doc) => { for (const part of parts(doc)) if (part.getAttribute("POSITION").getCount() > part.getIndices().getCount() * 0.43) part.getAttribute("NORMAL").dispose(); };

/** Նորմալ չունեցող մասերին՝ հարթ նորմալներ՝ ըստ հարևան եռանկյունների։ */
const smooth = (doc) => {
  for (const part of parts(doc)) {
    if (part.getAttribute("NORMAL")) continue;
    const at = part.getAttribute("POSITION").getArray(), index = part.getIndices().getArray(), sums = new Map();
    const key = (i) => [0, 1, 2].map((a) => Math.round(at[i * 3 + a] * 1e4)).join();
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((x) => at[index[t + k] * 3 + x]));
      const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      for (const k of [0, 1, 2]) { const id = key(index[t + k]), sum = sums.get(id) ?? [0, 0, 0]; n.forEach((v, i) => { sum[i] += v; }); sums.set(id, sum); }
    }
    const normals = new Float32Array(at.length);
    for (let i = 0; i < at.length / 3; i++) { const sum = sums.get(key(i)) ?? [0, 1, 0], size = Math.hypot(...sum) || 1; sum.forEach((v, a) => { normals[i * 3 + a] = v / size; }); }
    part.setAttribute("NORMAL", doc.createAccessor().setType("VEC3").setArray(normals).setBuffer(doc.getRoot().listBuffers()[0]));
  }
};

/** Պարզեցում՝ նորմալները հաշվի առնելով, որ փայլը չկոտրտվի. սխալը՝ մինչև ամբողջ իրի 2%-ը։ */
const simplify = (want) => (doc) => {
  const share = want / count(doc), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const part of parts(doc)) { const at = part.getAttribute("POSITION"); at.getMin([]).forEach((v, i) => { low[i] = Math.min(low[i], v); }); at.getMax([]).forEach((v, i) => { high[i] = Math.max(high[i], v); }); }
  const whole = Math.max(...high.map((v, i) => v - low[i]));
  for (const part of parts(doc)) {
    const index = new Uint32Array(part.getIndices().getArray()), at = new Float32Array(part.getAttribute("POSITION").getArray()), normals = new Float32Array(part.getAttribute("NORMAL").getArray());
    const target = Math.min(index.length, Math.max(12, Math.floor((index.length / 3) * share)) * 3), error = Math.min(1, (0.02 * whole) / MeshoptSimplifier.getScale(at, 3));
    const [slim] = MeshoptSimplifier.simplifyWithAttributes(index, at, 3, normals, 3, [0.25, 0.25, 0.25], null, target, error, ["Prune"]);
    part.getIndices().setArray(slim.length ? slim : index.slice(0, 3));
  }
};

for (const line of LIST) {
  const [id, want, size = 256] = line.split(":"), doc = await io.read(`${work}/${id}.glb`);
  await doc.transform(dedup(), flatten(), palette({ min: 2 }), join({ keepNamed: false }), weld());
  await doc.transform(loosen, weld(), smooth, simplify(Number(want)), prune());
  await doc.transform(textureCompress({ encoder: sharp, targetFormat: "webp", resize: [Number(size), Number(size)], quality: 80 }), meshopt({ encoder: MeshoptEncoder, level: "medium" }), prune());
  await io.write(`${out}/${id}.glb`, doc);
  console.log(id, Math.round(count(doc)), "եռանկյուն", Math.round(statSync(`${out}/${id}.glb`).size / 1024), "ԿԲ");
}

// Ինչ է անում այս ֆայլը. պատրաստում է app/church3d/vessels/*.glb-ները (եկեղեցու ներսի սպասքը)։
