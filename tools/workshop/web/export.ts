// Պատրաստի մոդելը՝ GLB, կայքի ձևաչափով. ամեն նյութը մեկ կտոր է և ունի կայքի քարի անունը։
import { BufferGeometry, Float32BufferAttribute, Matrix4, Mesh, MeshStandardMaterial, Scene, SRGBColorSpace, TextureLoader, type Texture } from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { itemOf } from "./catalog";
import { lookOf } from "./looks";
import { server } from "./server";
import { build, holesOf } from "./shapes";
import { pictured } from "./stage";
import type { Part, Project, Space } from "./types";

export async function makeModel(project: Project, space: Space): Promise<{ data: ArrayBuffer; faces: number }> {
  const parts = project.parts.filter((part) => part.space === space && !itemOf(space, part.type)?.guide), sets = new Map<string, number[]>(), scene = new Scene(), cut = new Set<string>(), holes = new Map<string, ReturnType<typeof holesOf>["holes"]>();
  for (const part of parts) { const found = holesOf(part, parts.filter((other) => other.on === part.id)); holes.set(part.id, found.holes); for (const id of found.cut) cut.add(id); }
  const pictures: Promise<void>[] = [];
  for (const part of parts) {
    const place = new Matrix4().makeRotationY((part.rot * Math.PI) / 180).setPosition(...part.at);
    for (const { look, geometry } of build(part, holes.get(part.id), cut.has(part.id))) {
      if (look === "image") { pictures.push(picture(project, part, geometry, place).then((mesh) => { scene.add(mesh); })); continue; }
      const { array } = geometry.applyMatrix4(place).attributes.position;
      let set = sets.get(look);
      if (!set) sets.set(look, (set = []));
      for (let i = 0; i < array.length; i++) set.push(Math.round(array[i] * 1000) / 1000);
    }
  }
  await Promise.all(pictures);
  let faces = 0;
  for (const [id, positions] of sets) {
    const look = lookOf(id), geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    faces += positions.length / 9;
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ name: look.stone, color: look.color, roughness: look.metal ? 0.45 : 0.95, metalness: look.metal ?? 0 }));
    mesh.name = look.stone;
    scene.add(mesh);
  }
  return { data: (await new GLTFExporter().parseAsync(scene, { binary: true })) as ArrayBuffer, faces };
}

async function picture(project: Project, part: Part, geometry: BufferGeometry, place: Matrix4) {
  let map: Texture | null = null;
  if (part.image) { map = await new TextureLoader().loadAsync(server.file(project.id, part.image)); map.colorSpace = SRGBColorSpace; }
  const mesh = new Mesh(pictured(geometry).applyMatrix4(place), new MeshStandardMaterial({ name: `pic-${part.id}`, map, color: map ? "#ffffff" : "#d8cbb0", roughness: 0.9 }));
  mesh.name = `pic-${part.id}`;
  return mesh;
}

// Ինչ է անում այս ֆայլը. հավաքում է պատրաստի GLB-ն. կանչում է save.tsx-ը։
