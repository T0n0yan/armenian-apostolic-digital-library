// Բոցերի և լամպերի փափուկ շողը ներսի տեսարանում։
import { AdditiveBlending, BufferGeometry, CanvasTexture, Float32BufferAttribute, Points, ShaderMaterial, type Vector3 } from "three";

/** Փափուկ շող (կլոր գրադիենտ)՝ բոցերի և լամպերի համար։ */
export function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,236,190,1)");
  g.addColorStop(0.25, "rgba(255,200,120,0.55)");
  g.addColorStop(1, "rgba(255,170,80,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

/** Թրթռացող շող. չափը և պայծառությունը փոխվում են GPU-ում (`time`), ամեն կետ՝ իր փուլով։ */
export type Flicker = { time: { value: number }; scale: { value: number } };
/** Բոլոր շողերը՝ մեկ Points-ով (մեկ draw call), առանց իրական լույսի աղբյուրների։ */
export function glowPoints(points: Vector3[], size: number, texture: CanvasTexture, flicker: Flicker, amount: number) {
  const geometry = new BufferGeometry().setFromPoints(points);
  geometry.setAttribute("phase", new Float32BufferAttribute(points.map((_, i) => (i * 2.399) % (Math.PI * 2)), 1));
  const material = new ShaderMaterial({
    uniforms: { map: { value: texture }, time: flicker.time, scale: flicker.scale, size: { value: size }, amount: { value: amount } },
    vertexShader: `
      attribute float phase;
      uniform float time, scale, size, amount;
      varying float vFlicker;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vFlicker = 1.0 - amount + amount * (0.6 * sin(time * 6.3 + phase) + 0.4 * sin(time * 11.7 + phase * 1.7));
        gl_PointSize = size * (0.85 + 0.15 * vFlicker) * scale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map;
      varying float vFlicker;
      void main() {
        vec4 c = texture2D(map, gl_PointCoord);
        gl_FragColor = vec4(c.rgb, c.a * 0.85 * clamp(vFlicker, 0.0, 1.2));
      }`,
    transparent: true, depthWrite: false, blending: AdditiveBlending,
  });
  return new Points(geometry, material);
}

// Ինչ է անում այս ֆայլը. նկարում է մոմերի ու լամպերի շողը. կանչում են scene.ts-ը և vessels.ts-ը։
