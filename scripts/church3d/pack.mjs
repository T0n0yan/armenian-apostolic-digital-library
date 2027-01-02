// Սեղմում է թեթևացված GLB-ն meshopt-ով (EXT_meshopt_compression). տեսքը նույնն է, ֆայլը՝ 2–3 անգամ փոքր։
// Կանչում է churches.py-ը slim.py-ից հետո։ Գրադարանը պետք է մեկ անգամ դնել՝ mkdir -p /home/claude/meshopt && cd /home/claude/meshopt && npm i meshoptimizer
//   node scripts/church3d/pack.mjs app/church3d/models/haghpat.glb …
import { readFileSync, writeFileSync } from "node:fs";

const { MeshoptEncoder } = await import(process.env.MESHOPT ?? "/home/claude/meshopt/node_modules/meshoptimizer/index.js");
await MeshoptEncoder.ready;
const NAME = "EXT_meshopt_compression", BITS = 17; // 17 բիթ՝ մոտ 1 մմ ճշտություն 60 մետրի վրա

for (const path of process.argv.slice(2)) {
  const file = readFileSync(path), head = file.readUInt32LE(12);
  const doc = JSON.parse(file.toString("utf8", 20, 20 + head)), blob = file.subarray(28 + head);
  if (doc.extensionsUsed?.includes(NAME)) continue;
  const floats = (at) => { const view = doc.bufferViews[doc.accessors[at].bufferView]; return new Float32Array(Uint8Array.from(blob.subarray(view.byteOffset, view.byteOffset + view.byteLength)).buffer); };
  const numbers = (at) => { const { bufferView, componentType } = doc.accessors[at], view = doc.bufferViews[bufferView], bytes = Uint8Array.from(blob.subarray(view.byteOffset, view.byteOffset + view.byteLength)).buffer; return Uint32Array.from(componentType === 5123 ? new Uint16Array(bytes, 0, doc.accessors[at].count) : new Uint32Array(bytes)); };
  const views = [], accessors = [], packed = [];
  let size = 0, plain = 0;
  const add = (data, accessor, count, stride, mode, filter, target) => {
    views.push({ buffer: 1, byteOffset: plain, byteLength: count * stride, ...(mode === "ATTRIBUTES" && { byteStride: stride }), target, extensions: { [NAME]: { buffer: 0, byteOffset: size, byteLength: data.length, byteStride: stride, count, mode, ...(filter && { filter }) } } });
    accessors.push({ ...accessor, bufferView: views.length - 1, count });
    const fill = Buffer.alloc((data.length + 3) & ~3);
    fill.set(data);
    packed.push(fill);
    size += fill.length;
    plain += (count * stride + 3) & ~3;
    return accessors.length - 1;
  };
  const done = new Map();
  for (const mesh of doc.meshes) for (const part of mesh.primitives) {
    const key = `${part.attributes.POSITION}:${part.indices}`;
    if (!done.has(key)) {
      const index = numbers(part.indices), place = floats(part.attributes.POSITION);
      const [order, count] = MeshoptEncoder.reorderMesh(index, true, true);
      const sorted = new Float32Array(count * 3);
      order.forEach((to, from) => { if (to !== 0xffffffff) sorted.set(place.subarray(from * 3, from * 3 + 3), to * 3); });
      const exact = MeshoptEncoder.encodeFilterExp(sorted, count, 12, BITS, "SharedComponent");
      const { min, max } = doc.accessors[part.attributes.POSITION];
      const wide = count > 65535 ? 4 : 2;
      const small = wide === 2 ? new Uint8Array(Uint16Array.from(index).buffer) : new Uint8Array(index.buffer);
      done.set(key, [
        add(MeshoptEncoder.encodeVertexBufferLevel(exact, count, 12, 2, 0), { componentType: 5126, type: "VEC3", min, max }, count, 12, "ATTRIBUTES", "EXPONENTIAL", 34962),
        add(MeshoptEncoder.encodeIndexBuffer(small, index.length, wide), { componentType: wide === 2 ? 5123 : 5125, type: "SCALAR" }, index.length, wide, "TRIANGLES", "", 34963),
      ]);
    }
    const [at, indices] = done.get(key);
    Object.assign(part, { attributes: { POSITION: at }, indices });
  }
  Object.assign(doc, { accessors, bufferViews: views, extensionsUsed: [...doc.extensionsUsed ?? [], NAME], extensionsRequired: [...doc.extensionsRequired ?? [], NAME], buffers: [{ byteLength: size }, { byteLength: plain, extensions: { [NAME]: { fallback: true } } }] });
  const text = Buffer.from(JSON.stringify(doc)), json = Buffer.alloc((text.length + 3) & ~3, 32);
  text.copy(json);
  const chunk = (length, type) => { const bytes = Buffer.alloc(8); bytes.writeUInt32LE(length, 0); bytes.write(type, 4, "latin1"); return bytes; };
  const start = Buffer.from("glTF\x02\0\0\0\0\0\0\0", "latin1");
  start.writeUInt32LE(28 + json.length + size, 8);
  writeFileSync(path, Buffer.concat([start, chunk(json.length, "JSON"), json, chunk(size, "BIN\0"), ...packed]));
  console.log(path, `${Math.round(file.length / 1024)} → ${Math.round((28 + json.length + size) / 1024)} KB`);
}

// Ինչ է անում այս ֆայլը. փոքրացնում է եկեղեցիների մոդելները, որ ավելի շատ մանրամաս տեղավորվի. բացում է app/church3d/types-models.ts-ի բեռնիչը։
