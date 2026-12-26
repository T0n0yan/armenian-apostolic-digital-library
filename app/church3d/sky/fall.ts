// Անձրևի կաթիլները, ձյան փաթիլները և թաց կամ ձյունոտ գետինը։ Շարժումը հաշվում է վիդեոքարտը, պրոցեսորը միայն ժամն է տալիս։
import { BufferAttribute, BufferGeometry, CircleGeometry, Color, LineSegments, Mesh, Points, ShaderMaterial } from "three";
import type { Rgb } from "./daylight";

const MOST = 1400;

/** Պատահական տեղեր. `ends`՝ քանի կետ ամեն կաթիլին (գծին՝ 2)։ */
function seeds(ends: number) {
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const data = new Float32Array(MOST * ends * 4), tip = new Float32Array(MOST * ends);
  for (let i = 0; i < MOST; i++) {
    const one = [next() * 2 - 1, next(), next() * 2 - 1, next()];
    for (let k = 0; k < ends; k++) { data.set(one, (i * ends + k) * 4); tip[i * ends + k] = k; }
  }
  // `position`-ը պետք է three.js-ին, որ իմանա կետերի թիվը. տեղը հաշվում է շեյդերը
  return new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(MOST * ends * 3), 3)).setAttribute("seed", new BufferAttribute(data, 4)).setAttribute("tip", new BufferAttribute(tip, 1));
}

const SHARED = "attribute vec4 seed; attribute float tip; uniform float clock, span, high, dotSize;";
const RAIN = `${SHARED} void main() {
  float y = high * (1.0 - fract(seed.y + clock * (1.5 + seed.w * 0.4))), size = 0.7 + seed.w * 0.7;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(seed.x * span + tip * 0.1 * size, y + tip * size, seed.z * span, 1.0); }`;
const SNOW = `${SHARED} void main() {
  vec4 at = modelViewMatrix * vec4(seed.x * span + sin(clock * 0.9 + seed.w * 9.0) * 0.6, high * (1.0 - fract(seed.y + clock * (0.07 + seed.w * 0.05))), seed.z * span + cos(clock * 0.7 + seed.w * 7.0) * 0.5, 1.0);
  gl_PointSize = min(dotSize * (0.6 + seed.w * 0.6) / -at.z, dotSize / span * 0.55); // տեսախցիկին շատ մոտ փաթիլը չի մեծանում
  gl_Position = projectionMatrix * at; }`;
const FLOOR = "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

export function createFall() {
  const shared = { clock: { value: 0 }, span: { value: 1 }, high: { value: 1 }, dotSize: { value: 1 } };
  const tint = { value: new Color() }, ground = { value: new Color() }, cover = { value: 0 }, sky = new Color();
  const thin = { transparent: true, depthWrite: false } as const;
  const rain = new LineSegments(seeds(2), new ShaderMaterial({ ...thin, uniforms: { ...shared, tint }, vertexShader: RAIN, fragmentShader: "uniform vec3 tint; void main() { gl_FragColor = vec4(tint, 0.36); }" }));
  const snow = new Points(seeds(1), new ShaderMaterial({ ...thin, uniforms: { ...shared, tint }, vertexShader: SNOW, fragmentShader: "uniform vec3 tint; void main() { gl_FragColor = vec4(tint, 0.9 * smoothstep(0.5, 0.2, length(gl_PointCoord - 0.5))); }" }));
  const floor = new Mesh(new CircleGeometry(1, 64), new ShaderMaterial({ ...thin, uniforms: { ground, cover }, vertexShader: FLOOR, fragmentShader: "varying vec2 vAt; uniform vec3 ground; uniform float cover; void main() { gl_FragColor = vec4(ground, cover * smoothstep(1.0, 0.45, length(vAt))); }" }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.03;
  floor.renderOrder = -5; // երկնքից հետո, ստվերից և լամպերի հետքից առաջ
  rain.frustumCulled = snow.frustumCulled = false;
  rain.visible = snow.visible = floor.visible = false;
  return {
    objects: [floor, rain, snow],
    fit(reach: number) { shared.span.value = reach * 1.2; shared.high.value = reach * 1.5; floor.scale.setScalar(reach * 1.15); },
    /** `day`՝ որքան ցերեկ է (0–1), `lying`՝ նստած ձյունը, `low`՝ հորիզոնի գույնը (գետինը մի քիչ վերցնում է այն)։ */
    set(raining: number, snowing: number, lying: number, day: number, low: Rgb) {
      rain.visible = raining > 0;
      snow.visible = snowing > 0;
      floor.visible = raining > 0 || lying > 0;
      rain.geometry.setDrawRange(0, 2 * Math.round(MOST * (0.35 + 0.65 * raining)));
      snow.geometry.setDrawRange(0, Math.round(MOST * (0.35 + 0.65 * snowing)));
      const bright = 0.3 + 0.7 * day;
      tint.value.setRGB(0.9 * bright, 0.94 * bright, bright);
      if (lying > 0) ground.value.setRGB(0.93 * bright, 0.95 * bright, 0.98 * bright); else ground.value.setRGB(0.3 * bright, 0.35 * bright, 0.41 * bright);
      ground.value.lerp(sky.setRGB(low[0] / 255, low[1] / 255, low[2] / 255), lying > 0 ? 0.35 : 0);
      cover.value = lying > 0 ? Math.min(0.95, 0.35 + lying * 0.6) : raining * 0.25 + 0.25;
    },
    /** `tall`՝ պատուհանի բարձրությունը պիքսելով (փաթիլի չափի համար)։ */
    tick(clock: number, tall: number) { shared.clock.value = clock; shared.dotSize.value = shared.span.value * 0.021 * tall; },
    dispose() { for (const { geometry, material } of [rain, snow, floor]) { geometry.dispose(); (material as ShaderMaterial).dispose(); } },
  };
}

// Ինչ է անում այս ֆայլը. տեղումները և գետինը. կանչում է weather-scene.ts-ը։
