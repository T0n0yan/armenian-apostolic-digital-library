// Հեռախոսի ժապավենն ու տեքստի ապակին՝ WebGL-ով (CSS backdrop-filter-ը շարժման մեջ կտրտվում էր)։
import type { ArtId } from "./art";
import { ROWS } from "./band";
import type { Layout } from "./layout";
import { PICTURE } from "./placeholder";

/** `rows`՝ band.ts-ի տողերը, `x`՝ որքան է շեղված մեջտեղից։ */
export type Strip = { id: ArtId; rows: Float32Array; size: { width: number; height: number }; x: number; alpha: number };
/** `tint`՝ ապակու երանգը և խտությունը, `shine`՝ եզրի փայլը։ */
export type Glass = { alpha: number; tint: [number, number, number, number]; shine: number };
export type Program = { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
type Build = (vertex: string, fragment: string, names: string[]) => Program | null;

const STRIP_VERTEX = `
attribute vec2 a;
uniform vec2 uView, uSize;
uniform float uX;
uniform vec3 uRows[${ROWS + 1}];
varying vec2 vAt;
varying float vLight;
void main() {
  vec3 row = uRows[int((a.x + 0.5) * ${ROWS}.0 + 0.5)];
  float w = 1.0 / row.y; // նեղը հեռու է. տառերը ճիշտ հեռանկարով են փոքրանում
  vAt = vec2(a.y + 0.5, a.x + 0.5);
  vLight = row.z;
  gl_Position = vec4((a.y * uSize.x + uX * w) * 2.0 / uView.x, (1.0 - row.x * 2.0 / uView.y) * w, 0.0, w);
}`;

const STRIP_FRAGMENT = `
precision highp float;
varying vec2 vAt;
varying float vLight;
uniform sampler2D uArt;
uniform vec2 uSize, uCrop;
uniform float uRadius, uAlpha;
void main() {
  vec2 e = abs(vAt - 0.5) * uSize - uSize * 0.5 + uRadius;
  float rim = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - uRadius;
  float pixel = 1.2 * length(vec2(dFdx(rim), dFdy(rim)));
  float inside = 1.0 - smoothstep(-pixel, 0.0, rim);
  vec2 uv = (vAt - 0.5) * uCrop + 0.5;
  gl_FragColor = vec4(texture2D(uArt, vec2(uv.x, 1.0 - uv.y)).rgb * vLight, 1.0) * inside * uAlpha;
}`;

const FULL_VERTEX = `
attribute vec2 a;
varying vec2 vUv;
void main() { vUv = a + 0.5; gl_Position = vec4(a * 2.0, 0.0, 1.0); }`;

const BLUR_FRAGMENT = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uArt;
uniform vec2 uStep;
void main() {
  vec4 c = texture2D(uArt, vUv) * 0.2;
  c += (texture2D(uArt, vUv + uStep * 1.4) + texture2D(uArt, vUv - uStep * 1.4)) * 0.24;
  c += (texture2D(uArt, vUv + uStep * 3.3) + texture2D(uArt, vUv - uStep * 3.3)) * 0.16;
  gl_FragColor = c;
}`;

// uPass. 2՝ ստվեր, 1՝ ջնջել տակի սուր պատկերը, 0՝ դնել ապակին
const GLASS_FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uArt, uSharp;
uniform vec2 uView;
uniform vec4 uBox, uTint;
uniform float uPass, uShine, uAlpha;
float box(vec2 p) {
  vec2 e = abs(p) - uBox.zw * 0.5 + 30.0;
  return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 30.0;
}
void main() {
  vec2 p = (vUv - 0.5) * uView - uBox.xy;
  float d = box(p);
  float inside = 1.0 - smoothstep(-0.7, 0.7, d);
  if (uPass > 1.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, smoothstep(26.0, -20.0, box(p + vec2(0.0, 7.0))) * 0.26 * (1.0 - inside) * uAlpha); return; }
  if (inside < 0.003) discard;
  if (uPass > 0.5) { gl_FragColor = vec4(inside * uAlpha); return; }
  vec2 n = normalize(vec2(box(p + vec2(1.0, 0.0)) - box(p - vec2(1.0, 0.0)), box(p + vec2(0.0, 1.0)) - box(p - vec2(0.0, 1.0))) + 1e-5);
  float lens = pow(1.0 - clamp(-d / 28.0, 0.0, 1.0), 2.0); // եզրին լույսը բեկվում է
  vec2 uv = (p + uBox.xy - n * lens * 46.0) / uView + 0.5;
  vec4 c = mix(texture2D(uArt, uv), texture2D(uSharp, uv), lens * 0.75);
  float t = uTint.a * (1.0 - lens * 0.5);
  c = vec4(c.rgb * (1.0 - t) + uTint.rgb * t, c.a * (1.0 - t) + t);
  float side = dot(n, normalize(vec2(-0.55, 0.85)));
  c += vec4((1.0 - smoothstep(0.0, 1.8, abs(d + 1.2))) * (0.14 + 0.6 * side * side) * uShine + smoothstep(0.0, 1.0, p.y / uBox.w + 0.5) * 0.06 * uShine);
  c.a = min(c.a, 1.0);
  c.rgb = min(c.rgb, vec3(c.a));
  gl_FragColor = c * inside * uAlpha;
}`;

/** `modern`՝ WebGL 2. այնտեղ dFdx-ը միայն նոր գրելաձևով է։ */
export function createRibbon(gl: WebGLRenderingContext, modern: boolean, build: Build, count: number) {
  if (!modern && !gl.getExtension("OES_standard_derivatives")) return null;
  const vertex = modern ? `#version 300 es\n#define attribute in\n#define varying out\n${STRIP_VERTEX}` : STRIP_VERTEX;
  const fragment = modern ? `#version 300 es\n#define varying in\n#define texture2D texture\nout highp vec4 outColor;\n#define gl_FragColor outColor\n${STRIP_FRAGMENT}` : `#extension GL_OES_standard_derivatives : enable\n${STRIP_FRAGMENT}`;
  const strip = build(vertex, fragment, ["uView", "uSize", "uX", "uRows", "uCrop", "uRadius", "uAlpha"]);
  const blur = build(FULL_VERTEX, BLUR_FRAGMENT, ["uStep"]);
  const plate = build(FULL_VERTEX, GLASS_FRAGMENT, ["uSharp", "uView", "uBox", "uTint", "uPass", "uShine", "uAlpha"]);
  if (!strip || !blur || !plate) return null;
  const more = gl.getExtension("EXT_texture_filter_anisotropic");
  const sharp = new WeakSet<WebGLTexture>();

  const sheet = () => ({ texture: gl.createTexture(), frame: gl.createFramebuffer(), width: 0, height: 0 });
  type Sheet = ReturnType<typeof sheet>;
  const [copy, soft, half] = [sheet(), sheet(), sheet()];
  function fit(target: Sheet, width: number, height: number) {
    if (target.width === width && target.height === height) return;
    Object.assign(target, { width, height });
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
  }
  const fill = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, count);

  function drawStrips(strips: Strip[], layout: Layout, textureOf: (id: ArtId) => WebGLTexture | null, radius: number) {
    const { program, at } = strip!;
    gl.useProgram(program);
    gl.uniform2f(at.uView, layout.width, layout.height);
    gl.uniform1f(at.uRadius, radius);
    for (const { id, rows, size, x, alpha } of strips) {
      const texture = alpha > 0.003 ? textureOf(id) : null;
      if (!texture) continue;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      if (more && !sharp.has(texture)) { gl.texParameterf(gl.TEXTURE_2D, more.TEXTURE_MAX_ANISOTROPY_EXT, 8); sharp.add(texture); }
      // Նկարը լցնում է շրջանակը, ավելորդը կտրվում է կողքերից կամ վերևից
      const shape = (size.height / size.width) / (PICTURE.height / PICTURE.width);
      gl.uniform2f(at.uCrop, Math.min(1, 1 / shape), Math.min(1, shape));
      gl.uniform2f(at.uSize, size.width, size.height);
      gl.uniform1f(at.uX, x);
      gl.uniform1f(at.uAlpha, alpha);
      gl.uniform3fv(at.uRows, rows);
      fill();
    }
  }

  return {
    draw(strips: Strip[], glass: Glass | null, layout: Layout, textureOf: (id: ArtId) => WebGLTexture | null, radius: number) {
      const { width, height, panel } = layout;
      const canvas = gl.canvas;
      drawStrips(strips, layout, textureOf, radius);
      if (!glass || glass.alpha < 0.004) return;
      // Պատճենը էկրանի որակով է (փոքր պատճենից ապակու հետևը դողում էր), բայց նկարում ենք միայն ապակու տակի մասը
      const scale = Math.min(canvas.width / width, 2);
      fit(copy, Math.round((width * scale) / 2) * 2, Math.round((height * scale) / 2) * 2);
      fit(soft, copy.width / 2, copy.height / 2);
      fit(half, soft.width, soft.height);
      const open = (target: Sheet) => {
        const part = target.height / height;
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
        gl.viewport(0, 0, target.width, target.height);
        gl.scissor(0, Math.max(0, Math.floor((height - panel.top - panel.height - 60) * part)), target.width, Math.ceil((panel.height + 120) * part));
      };
      gl.enable(gl.SCISSOR_TEST);
      open(copy);
      gl.clear(gl.COLOR_BUFFER_BIT);
      drawStrips(strips, layout, textureOf, radius);
      gl.disable(gl.BLEND);
      gl.useProgram(blur!.program);
      for (const [from, to, x, y] of [[copy, half, 0.8, 0], [half, soft, 0, 0.8]] as const) {
        open(to);
        gl.bindTexture(gl.TEXTURE_2D, from.texture);
        gl.uniform2f(blur!.at.uStep, x / soft.width, y / soft.height);
        fill();
      }
      gl.disable(gl.SCISSOR_TEST);
      gl.enable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const { program, at } = plate!;
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, copy.texture);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, soft.texture);
      gl.uniform1i(at.uSharp, 1);
      gl.uniform2f(at.uView, width, height);
      gl.uniform4f(at.uBox, panel.left + panel.width / 2 - width / 2, height / 2 - panel.top - panel.height / 2, panel.width, panel.height);
      gl.uniform4f(at.uTint, ...glass.tint);
      gl.uniform1f(at.uShine, glass.shine);
      gl.uniform1f(at.uAlpha, glass.alpha);
      gl.uniform1f(at.uPass, 2);
      fill();
      gl.uniform1f(at.uPass, 1);
      gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
      fill();
      gl.uniform1f(at.uPass, 0);
      gl.blendFunc(gl.ONE, gl.ONE);
      fill();
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    },
  };
}

// Ինչ է անում այս ֆայլը. նկարում է հեռախոսի ժապավենը և դրա վրայի ապակին (հետևը երևում է մի քիչ մշուշված)։
