// Երկինքը եկեղեցու հետևում. գույնը, արևի սկավառակն ու շողը և աստղերը՝ մեկ թեթև շեյդերով։
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, Vector2, Vector3, type PerspectiveCamera } from "three";
import type { Daylight, Rgb } from "./daylight";
import type { Sun } from "./sun-path";

const FRAGMENT = `
  uniform vec3 top, low, hot; uniform vec2 at; uniform float disc, glow, stars, side, aspect, veil; varying vec2 vAt;
  float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }
  void main() {
    vec3 color = mix(low, top, smoothstep(0.12, 1.0, vAt.y));
    if (veil > 0.0) { // ամպերի մեղմ շերտերը
      vec2 p = vec2(vAt.x * aspect * 2.2, vAt.y * 5.0); float thick = blot(p) * 0.55 + blot(p * 2.3 + 5.0) * 0.3 + blot(p * 5.0 + 9.0) * 0.15;
      color *= 1.0 + (thick - 0.5) * 0.34 * veil * smoothstep(0.3, 0.8, vAt.y);
    }
    vec2 way = (vAt - at) * vec2(aspect, 1.0); float far = length(way);
    color = mix(color, hot, glow * (0.42 * exp(-far * far / 0.02) + 0.4 * exp(-far * far / 0.22)));
    color = mix(color, hot, side * (vAt.x * 0.5 + 0.5) * (1.0 - vAt.y) * glow * 0.25); // արևի կողմը քիչ ավելի տաք է
    color = mix(color, mix(hot, vec3(1.0, 0.95, 0.76), 0.6), disc * smoothstep(0.048, 0.04, far));
    if (stars > 0.0) {
      vec2 cell = vec2(vAt.x * aspect, vAt.y) * 26.0, id = floor(cell); float seed = dice(id);
      vec2 spot = fract(cell) - 0.2 - 0.6 * vec2(dice(id + 7.0), dice(id + 13.0));
      color += stars * step(0.72, seed) * smoothstep(0.3, 0.85, vAt.y) * smoothstep(0.075, 0.0, length(spot)) * (0.25 + 0.6 * dice(id + 3.0));
    }
    gl_FragColor = vec4(color + (dice(gl_FragCoord.xy) - 0.5) / 255.0, 1.0); // աղմուկը թաքցնում է գույնի շերտերը
  }`;

const ramp = (from: number, to: number, value: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));
const color = (to: Vector3, [r, g, b]: Rgb) => to.set(r / 255, g / 255, b / 255);

export function createBackdrop() {
  const uniforms = {
    top: { value: new Vector3() }, low: { value: new Vector3() }, hot: { value: new Vector3() }, at: { value: new Vector2(9, 9) },
    disc: { value: 0 }, glow: { value: 0 }, stars: { value: 0 }, side: { value: 0 }, veil: { value: 0 }, aspect: { value: 1 },
  };
  // Մեկ մեծ եռանկյունի ամբողջ պատուհանի վրա
  const shape = new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const mesh = new Mesh(shape, new ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }",
    fragmentShader: FRAGMENT,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  let sun: Sun = { height: 90, way: [0, 1, 0] };
  const look = new Vector3();

  return {
    mesh,
    /** `veil`՝ որքան են ամպերը փակում արևն ու աստղերը (0–1)։ */
    paint(light: Daylight, next: Sun, veil: number) {
      sun = next;
      const { height } = sun, warm = ramp(0, 16, height), clear = 1 - veil;
      color(uniforms.top.value, light.top);
      color(uniforms.low.value, light.low);
      uniforms.hot.value.set(1, 0.48 + 0.47 * warm, 0.21 + 0.6 * warm);
      uniforms.disc.value = ramp(-1.5, 0.5, height) * clear;
      uniforms.glow.value = ramp(-9, 0, height) * (1 - 0.65 * ramp(18, 38, height)) * clear;
      uniforms.stars.value = light.stars; // ամպերն արդեն հաշված են (weather.ts)
      uniforms.veil.value = veil;
    },
    /**
     * Արևը հորիզոնական ուղղությամբ իր իրական տեղում է՝ տեսախցիկի նկատմամբ, և պտտելիս շարժվում է։ Տեսախցիկը վերևից է
     * նայում, ու իրական հորիզոնը կադրից դուրս է, ուստի բարձրությունը պայմանական է. մայր է մտնում եկեղեցու կեսի մոտ։
     */
    aim(camera: PerspectiveCamera) {
      camera.getWorldDirection(look);
      const flat = Math.hypot(look.x, look.z) || 1, span = Math.hypot(sun.way[0], sun.way[2]) || 1;
      const ahead = (look.x * sun.way[0] + look.z * sun.way[2]) / flat / span, right = (look.x * sun.way[2] - look.z * sun.way[0]) / flat / span;
      const wide = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
      uniforms.aspect.value = camera.aspect;
      uniforms.side.value = right;
      // Թիկունքի արևը պատուհանում չկա
      uniforms.at.value.set(ahead > 0.05 ? 0.5 + right / ahead / wide / 2 : right < 0 ? -9 : 9, 0.36 + sun.height * 0.019);
    },
    dispose() { shape.dispose(); mesh.material.dispose(); },
  };
}

// Ինչ է անում այս ֆայլը. նկարում է երկինքը եկեղեցու հետևում. կանչում է types-light.ts-ը։
