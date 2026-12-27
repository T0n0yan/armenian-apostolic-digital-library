import { BufferAttribute, CanvasTexture, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, SRGBColorSpace, TorusGeometry,
  Vector3, type Material, type Texture } from "three";
import type { Bench } from "./bench";

export function flatPiece(texture: Texture, rect: number[], w: number, h: number, scale: number, base: number, axis: number, material: Material) {
  const [x0, y0, x1, y1] = rect;
  const geometry = new PlaneGeometry((x1 - x0) * scale, (y1 - y0) * scale);
  const uv = geometry.attributes.uv as BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / w, 1 - (y1 - uv.getY(i) * (y1 - y0)) / h);
  const mesh = new Mesh(geometry, material);
  mesh.position.set(((x0 + x1) / 2 - axis) * scale, (base - (y0 + y1) / 2) * scale, 0);
  void texture;
  return mesh;
}

/** Շղթա A-ից B՝ օղակներով (InstancedMesh)։ */
export function chain(from: Vector3, to: Vector3, link: number, material: Material) {
  const length = from.distanceTo(to);
  const count = Math.max(2, Math.round(length / (link * 0.78)));
  const geometry = new TorusGeometry(link * 0.42, link * 0.1, 6, 12);
  geometry.scale(0.75, 1.25, 1);
  const mesh = new InstancedMesh(geometry, material, count);
  const dir = to.clone().sub(from).normalize();
  const align = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir);
  const twist = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI / 2);
  const m = new Matrix4();
  for (let i = 0; i < count; i++) {
    const p = from.clone().lerp(to, (i + 0.5) / count);
    const q = align.clone();
    if (i % 2) q.multiply(twist);
    m.compose(p, q, new Vector3(1, 1, 1));
    mesh.setMatrixAt(i, m);
  }
  return mesh;
}

export function metal(tone: "silver" | "gold" | "dark") {
  const color = { silver: 0xd9d6cf, gold: 0xd8b56a, dark: 0x8d877c }[tone];
  return new MeshStandardMaterial({ color, metalness: 1, roughness: tone === "dark" ? 0.45 : 0.28, envMapIntensity: 1.1 });
}

/** Լուսանկարի ալֆան՝ առանձին մոխրագույն տեքստուրա (alphaMap-ը կարդում է կանաչ ալիքը)։ */
function alphaTexture(image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < data.data.length; i += 4) { const a = data.data[i + 3]; data.data[i] = a; data.data[i + 1] = a; data.data[i + 2] = a; data.data[i + 3] = 255; }
  ctx.putImageData(data, 0, 0);
  return new CanvasTexture(canvas);
}

/** Փափուկ ստվեր իրի տակ։ */
export function contactShadow(radius: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(0,0,0,0.55)"); g.addColorStop(0.55, "rgba(0,0,0,0.18)"); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const mesh = new Mesh(new PlaneGeometry(radius * 2, radius * 2), new MeshStandardMaterial({ map: new CanvasTexture(canvas), transparent: true, depthWrite: false, roughness: 1 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.002;
  mesh.userData.shadow = true;
  return mesh;
}

/** Մոխրագույն նկարի պիքսելները (ռելիեֆի համար)։ */
export function readGray(url: string) {
  return new Promise<{ data: Uint8ClampedArray; w: number; h: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = img.naturalWidth; c.height = img.naturalHeight;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0);
      resolve({ data: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height });
    };
    img.onerror = reject;
    img.src = url;
  });
}

/** Մոխրագույն փոշոտ տեքստուրա (մոխիր, ածուխի մակերես)։ */
export function speckTexture(bench: Bench, base: string, light: string, dark: string, n = 2600) {
  const { disposables } = bench;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = base; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? light : dark;
    ctx.globalAlpha = 0.15 + Math.random() * 0.4;
    const r = Math.random() * 2.4 + 0.4;
    ctx.beginPath(); ctx.arc(Math.random() * 256, Math.random() * 256, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  disposables.push(t);
  return t;
}

// Ինչ է անում այս ֆայլը. ընդհանուր մանր կտորներ (շղթա, մետաղ, ստվեր, տեքստուրաներ). կանչում են կառուցողները։
