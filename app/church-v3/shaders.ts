import { FADE } from "./layout";

const range = ([from, to]: readonly [number, number]) => `${from.toFixed(3)}, ${to.toFixed(3)}`;

export const PLANE_VERTEX = `
attribute vec2 a;
uniform mat3 uMatrix;
uniform highp vec2 uSize;
uniform float uBow, uFit;
varying vec2 vP;
void main() {
  vP = a * (uSize + 88.0); // 44 px՝ ստվերի տեղը
  vec2 p = vP / uSize;
  vec3 q = uMatrix * vec3(p, 1.0);
  float u = p.x * uFit * 2.0;
  q.y += uBow * (1.0 - u * u) * q.z; // թեթև կամար
  gl_Position = vec4(q.xy, 0.0, q.z);
}`;

export const PLANE_FRAGMENT = `
precision highp float;
uniform sampler2D uArt;
uniform float uColor, uAlpha, uLight, uReach, uRadius, uShade;
uniform vec2 uPointer, uSize, uCrop, uFocus, uFade, uEdge;
varying vec2 vP;
float box(vec2 p) {
  vec2 e = abs(p) - uSize * 0.5 + uRadius;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - uRadius;
}
void main() {
  float rim = box(vP);
  float inside = 1.0 - smoothstep(-0.6, 0.6, rim);
  vec2 out2 = abs(vP) - uSize * 0.5;
  float below = max(box(vP + vec2(0.0, 12.0)), 0.0);
  float shade = uShade * exp(-below * below / 240.0) * (1.0 - smoothstep(30.0, 44.0, max(out2.x, out2.y))) * (1.0 - inside);
  if (inside + shade < 0.003) discard;
  vec2 uv = vP / uSize * uCrop + 0.5 + uFocus;
  vec4 art = texture2D(uArt, uv); // գույնն արդեն բազմապատկված է թափանցիկությամբ
  vec3 c = art.rgb;
  c = mix(dot(c, vec3(0.3, 0.59, 0.11)) * vec3(1.05, 1.0, 0.93), c, uColor); // տաք, թղթի երանգով մոխրագույն
  c += (1.0 - smoothstep(0.0, uReach, distance(gl_FragCoord.xy, uPointer))) * uLight * art.a;
  // Ցանկի էջում նկարը ներքևում (համակարգչում նաև ձախում) մարում է, տակից երևում է էջի ֆոնը
  vec2 at = vP / uSize + 0.5;
  inside *= (1.0 - uFade.x * smoothstep(uEdge.x, uEdge.y, 1.0 - at.y)) * mix(1.0, smoothstep(${range(FADE.side)}, at.x), uFade.y);
  gl_FragColor = (vec4(c, art.a) * inside + vec4(0.0, 0.0, 0.0, shade)) * uAlpha;
}`;

export const LABEL_VERTEX = `
attribute vec2 a;
uniform vec4 uBox;
varying vec2 vUv;
void main() {
  vUv = a + 0.5;
  gl_Position = vec4(uBox.xy + vUv * uBox.zw, 0.0, 1.0);
}`;

export const LABEL_FRAGMENT = `
precision highp float;
uniform sampler2D uArt;
uniform vec3 uTint;
uniform float uAlpha;
varying vec2 vUv;
void main() {
  float ink = texture2D(uArt, vUv).a * uAlpha;
  gl_FragColor = vec4(uTint * ink, ink);
}`;

// Ինչ է անում այս ֆայլը. վիդեոքարտի ծրագրերը (shader)՝ թեք նկարինը և վերնագրինը. կանչում է renderer.ts-ը։
