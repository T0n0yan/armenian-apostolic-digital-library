// Երկինքը եկեղեցու հետևում՝ օրվա պահի գույներով։ Արև և աստղեր չենք նկարում (տիրոջ որոշում, 2026-12-27)։
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector3, type PerspectiveCamera } from "three";
import type { Daylight, Rgb } from "./daylight";

const FRAGMENT = `
  uniform vec3 top, low; uniform float aspect, veil; varying vec2 vAt;
  float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    vec3 color = mix(low, top, smoothstep(0.12, 1.0, vAt.y));
    if (veil > 0.0) { // ամպերի մեղմ շերտերը
      vec2 p = vec2(vAt.x * aspect * 2.2, vAt.y * 5.0); float thick = blot(p) * 0.55 + blot(p * 2.3 + 5.0) * 0.3 + blot(p * 5.0 + 9.0) * 0.15;
      color *= 1.0 + (thick - 0.5) * 0.34 * veil * smoothstep(0.3, 0.8, vAt.y);
    }
    gl_FragColor = vec4(color + (dice(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); // աղմուկը թաքցնում է գույնի շերտերը
  }`;

const color = (to: Vector3, [r, g, b]: Rgb) => to.set(r / 255, g / 255, b / 255);

export function createBackdrop() {
  const uniforms = { top: { value: new Vector3() }, low: { value: new Vector3() }, veil: { value: 0 }, aspect: { value: 1 } };
  // Մեկ մեծ եռանկյունի ամբողջ պատուհանի վրա
  const shape = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new Mesh(shape, new ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }",
    fragmentShader: FRAGMENT,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return {
    mesh,
    /** `veil`՝ որքան ամպամած է (0–1)։ */
    paint(light: Daylight, veil: number) {
      color(uniforms.top.value, light.top);
      color(uniforms.low.value, light.low);
      uniforms.veil.value = veil;
    },
    /** Ամեն կադրից առաջ. պատուհանի չափը կարող է փոխված լինել։ */
    fit(camera: PerspectiveCamera) { uniforms.aspect.value = camera.aspect; },
    dispose() { shape.dispose(); mesh.material.dispose(); },
  };
}

// Ինչ է անում այս ֆայլը. նկարում է երկինքը եկեղեցու հետևում. կանչում է types-light.ts-ը։
