export const PLANE_VERTEX = `
attribute vec2 a;
uniform mat4 uMatrix;
uniform highp vec2 uSize;
uniform float uBend;
varying vec2 vUv;
void main() {
  float edge = 4.0 * a.x * a.x;
  vec3 p = vec3(a * uSize, 0.0);
  p.y -= uBend * uSize.y * edge;
  p.x += uBend * uSize.y * a.x * a.y * 2.0;
  p.z -= uBend * uSize.x * edge * 0.5;
  vUv = a + 0.5;
  gl_Position = uMatrix * vec4(p, 1.0);
}`;

export const PLANE_FRAGMENT = `
precision highp float;
uniform sampler2D uArt;
uniform float uColor, uAlpha, uZoom, uShift, uLight, uReach;
uniform vec2 uPointer, uSize, uCrop;
uniform vec4 uEdge;
uniform float uRadius;
varying vec2 vUv;
void main() {
  // Կլոր անկյուններ՝ ինչպես կայքի քարտերը
  vec2 corner = abs(vUv - 0.5) * uSize - uSize * 0.5 + uRadius;
  float rim = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - uRadius;
  float dot1 = uRadius / 22.0; // էկրանի 1 px-ը նկարի չափերով (layout.ts, RADIUS)
  float inside = 1.0 - smoothstep(-0.6, 0.6, rim / dot1);
  if (inside <= 0.0) discard;
  vec2 uv = (vUv - 0.5) * uCrop / uZoom + 0.5 + vec2(0.0, uShift);
  vec4 art = texture2D(uArt, uv); // գույնն արդեն բազմապատկված է թափանցիկությամբ
  vec3 c = art.rgb;
  c = mix(dot(c, vec3(0.3, 0.59, 0.11)) * vec3(1.1, 1.0, 0.86), c, uColor); // տաք, թղթի երանգով մոխրագույն
  c += (1.0 - smoothstep(0.0, uReach, distance(gl_FragCoord.xy, uPointer))) * uLight * art.a;
  float line = (1.0 - smoothstep(0.4, 1.3, abs(rim / dot1 + 1.0))) * uEdge.a; // բարակ եզր
  vec4 all = vec4(c, art.a) * (1.0 - line) + vec4(uEdge.rgb, 1.0) * line;
  gl_FragColor = all * uAlpha * inside;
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
