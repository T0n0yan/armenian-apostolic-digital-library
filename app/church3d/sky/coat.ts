// Թաց քարեր, պատերով իջնող կաթիլներ, նստած ձյուն և մառախուղ՝ ավելացված եկեղեցու նյութերի շեյդերին։
import { Color, type IUniform, type MeshStandardMaterial } from "three";

const HEAD = `
  uniform float wet, lying, clock, mist, mistFrom, coverHigh; uniform vec3 mistColor; uniform sampler2D coverMap; uniform mat4 coverView;
  float dice(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y); }
  float openAbove(vec3 at) { // 1՝ բաց երկնքի տակ, 0՝ ծածկի
    vec4 seen = coverView * vec4(at, 1.0); vec2 spot = seen.xy * 0.5 + 0.5; float deep = seen.z * 0.5 + 0.5 - 0.45 / coverHigh, sum = 0.0;
    for (int i = 0; i < 4; i++) { vec2 aside = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0) * 0.0035; sum += step(deep, texture2D(coverMap, spot + aside).r); }
    return sum * 0.25;
  }`;

const ON_STONE = `
  if (wet + lying > 0.0) {
    vec3 face = inverseTransformDirection(normal, viewMatrix), at = vLampAt;
    float steep = 1.0 - abs(face.y), along = dot(at.xz, normalize(vec2(-face.z, face.x) + 1e-4));
    float open = openAbove(at + face * mix(0.4, 1.1, steep)); // անձրևը թեք է գալիս. նեղ քիվը պատը չի պահում
    vec2 flatAt = steep > 0.5 ? vec2(along, at.y) : at.xz;
    float patchy = blot(flatAt * 1.7) * 0.6 + blot(flatAt * 5.0) * 0.4;
    if (wet > 0.0) {
      float runs = 0.0;
      for (int k = 0; k < 2; k++) { // երկու շերտ կաթիլ՝ տարբեր լայնությամբ և արագությամբ
        float cell = 0.42 + float(k) * 0.23, seed = dice(vec2(floor(along / cell), float(k) + 3.0)), x = fract(along / cell) - 0.3 - seed * 0.4, y = fract(at.y * 0.16 + clock * (0.22 + seed * 0.25) + seed * 9.0);
        runs += smoothstep(0.07, 0.0, abs(x + sin(at.y * 2.0 + seed * 6.0) * 0.05)) * smoothstep(0.0, 0.04, y) * smoothstep(0.55, 0.0, y) * step(0.35, seed);
      }
      vec2 drop = floor(at.xz * 3.2); float hit = fract(clock * 1.7 + dice(drop) * 7.0); // տանիքին ընկնող կաթիլներ
      float splash = smoothstep(0.5, 0.9, face.y) * smoothstep(0.12, 0.0, abs(length(fract(at.xz * 3.2) - 0.5) - hit * 0.45)) * (1.0 - hit) * step(0.55, dice(drop + 4.0));
      float soak = wet * open * (0.8 + 0.2 * patchy);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.49, 0.52), soak);
      roughnessFactor = mix(roughnessFactor, 0.22, soak);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.68, 0.76), min(1.0, runs * steep * 0.5 + splash * 0.4 + smoothstep(0.35, 0.9, face.y) * 0.14) * wet * open);
    }
    float lie = smoothstep(0.32, 0.62, face.y + (patchy - 0.5) * 0.55 + (lying - 0.8) * 0.5) * step(0.01, lying) * open;
    float dust = steep * smoothstep(0.7, 0.9, patchy) * lying * open * 0.28;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.9, 0.97), clamp(lie + dust, 0.0, 1.0));
    roughnessFactor = mix(roughnessFactor, 0.95, lie);
  }`;
const IN_MIST = "if (mist > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, mistColor, mist * (0.3 + 0.55 * smoothstep(-0.5, 0.6, vViewPosition.z / mistFrom - 1.0)));";

export function createCoat(cover: Record<string, IUniform>) {
  const uniforms = {
    wet: { value: 0 }, lying: { value: 0 }, clock: { value: 0 }, mist: { value: 0 }, mistFrom: { value: 1 }, mistColor: { value: new Color() }, ...cover,
  };
  return {
    uniforms,
    /** Հագցնել նյութին՝ գիշերային լամպերից հետո (night.ts-ի `light`, `vLampAt`-ը նրանից է)։ */
    wear(material: MeshStandardMaterial) {
      const before = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        before.call(material, shader, renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", `#include <common>\n${HEAD}`)
          .replace("#include <lights_physical_fragment>", `${ON_STONE}\n#include <lights_physical_fragment>`)
          .replace("#include <dithering_fragment>", `#include <dithering_fragment>\n${IN_MIST}`);
      };
    },
  };
}

// Ինչ է անում այս ֆայլը. եղանակի հետքը քարերին. կանչում է weather-scene.ts-ը։
