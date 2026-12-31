// Սկանի շարժիչի ելքը (OBJ + նկար) → մեկ թեթև GLB, որ հեռախոսն էլ բացի։
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { run } from "./paths.mjs";

/** OBJ-ի տեքստը → կետեր, նկարի կոորդինատներ, եռանկյուններ։ */
export function parseObj(text) {
  const at = [], uv = [], outAt = [], outUv = [], index = [], seen = new Map();
  const corner = (word) => {
    const known = seen.get(word);
    if (known !== undefined) return known;
    const [v, t] = word.split("/").map(Number);
    const vi = (v < 0 ? at.length / 3 + v : v - 1) * 3, ti = (t < 0 ? uv.length / 2 + t : (t || 0) - 1) * 2;
    outAt.push(at[vi], at[vi + 1], at[vi + 2]);
    outUv.push(ti >= 0 ? uv[ti] : 0, ti >= 0 ? 1 - uv[ti + 1] : 0);
    seen.set(word, seen.size);
    return seen.size - 1;
  };
  for (const line of text.split("\n")) {
    const words = line.trim().split(/\s+/u);
    if (words[0] === "v") at.push(+words[1], +words[2], +words[3]);
    else if (words[0] === "vt") uv.push(+words[1], +words[2]);
    else if (words[0] === "f") for (let k = 2; k < words.length - 1; k++) index.push(corner(words[1]), corner(words[k]), corner(words[k + 1]));
  }
  return { at: new Float32Array(outAt), uv: new Float32Array(outUv), index: new Uint32Array(index) };
}

const pad = (buffer, fill = 0) => Buffer.concat([buffer, Buffer.alloc((4 - (buffer.length % 4)) % 4, fill)]);

export function toGlb({ at, uv, index }, image) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < at.length; i++) { min[i % 3] = Math.min(min[i % 3], at[i]); max[i % 3] = Math.max(max[i % 3], at[i]); }
  const blocks = [at, uv, index].map((array) => Buffer.from(array.buffer, array.byteOffset, array.byteLength));
  if (image) blocks.push(image);
  let from = 0;
  const bufferViews = blocks.map((block, k) => { const view = { buffer: 0, byteOffset: from, byteLength: block.length, ...(k < 2 ? { target: 34962 } : k === 2 ? { target: 34963 } : {}) }; from += pad(block).length; return view; });
  const json = {
    asset: { version: "2.0", generator: "church-workshop" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: "scan" }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, indices: 2, material: 0 }] }],
    materials: [{ name: "scan", doubleSided: true, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 1, ...(image ? { baseColorTexture: { index: 0 } } : {}) } }],
    accessors: [{ bufferView: 0, componentType: 5126, count: at.length / 3, type: "VEC3", min, max }, { bufferView: 1, componentType: 5126, count: uv.length / 2, type: "VEC2" }, { bufferView: 2, componentType: 5125, count: index.length, type: "SCALAR" }],
    bufferViews, buffers: [{ byteLength: from }],
    ...(image ? { images: [{ bufferView: 3, mimeType: "image/jpeg" }], textures: [{ source: 0 }] } : {}),
  };
  const head = pad(Buffer.from(JSON.stringify(json)), 32), body = Buffer.concat(blocks.map((block) => pad(block)));
  const chunk = (data, type) => { const top = Buffer.alloc(8); top.writeUInt32LE(data.length, 0); top.writeUInt32LE(type, 4); return Buffer.concat([top, data]); };
  const rest = Buffer.concat([chunk(head, 0x4e4f534a), chunk(body, 0x004e4942)]), top = Buffer.alloc(12);
  top.writeUInt32LE(0x46546c67, 0); top.writeUInt32LE(2, 4); top.writeUInt32LE(rest.length + 12, 8);
  return Buffer.concat([top, rest]);
}

export async function objFolderToGlb(dir, target) {
  const files = await readdir(dir);
  const obj = files.find((name) => name.endsWith(".obj"));
  if (!obj) throw new Error("no-obj");
  // Գույնի նկարը. մյուսները (խորդուբորդ, ստվեր) դիտելու համար պետք չեն
  const picture = files.find((name) => /tex0|diffuse|albedo|basecolor/iu.test(name) && /\.(png|jpe?g)$/iu.test(name)) ?? files.find((name) => /\.(png|jpe?g)$/iu.test(name));
  let image = null;
  if (picture) {
    const jpg = join(dir, "color-4096.jpg");
    await run("/usr/bin/sips", ["-s", "format", "jpeg", "-s", "formatOptions", "80", "-Z", "4096", join(dir, picture), "--out", jpg]);
    image = await readFile(jpg);
  }
  const mesh = parseObj(await readFile(join(dir, obj), "utf8"));
  await writeFile(target, toGlb(mesh, image));
  return mesh.index.length / 3;
}

// Ինչ է անում այս ֆայլը. սկանը դարձնում է GLB. կանչում է scan.mjs-ը։
