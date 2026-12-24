// Ապակիները (սլայդի տեքստը, բաժինների անունները)՝ WebGL-ով (CSS backdrop-filter-ը շարժման մեջ կտրտվում էր)։
import type { Layout } from "./layout";

/** `box`՝ տեղը էկրանին (px), `tint`՝ ապակու երանգը և խտությունը, `notch`՝ կտրվածքը աջ ներքևի անկյունում (layout.ts, panel)։ */
export type Glass = { box: { left: number; top: number; width: number; height: number; round?: number; notch?: { size: number; round: number } }; alpha: number; tint: [number, number, number, number] };
export type Program = { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
type Build = (vertex: string, fragment: string, names: string[]) => Program | null;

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
uniform vec2 uNotch; // կտրվածքի կողմը և ներսի անկյան շառավիղը, 0՝ կտրվածք չկա
uniform float uPass, uAlpha, uRound;
float corner(vec2 e, float r) { return length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - r; }
float box(vec2 p) {
  float d = corner(abs(p) - uBox.zw * 0.5 + uRound, uRound);
  if (uNotch.x < 1.0) return d;
  // Հանել մենյուի կոճակի տեղը և կլորացնել այն երկու ծայրերը, որտեղ կտրվածքը հանդիպում է ապակու եզրին
  vec2 at = vec2(uBox.z, -uBox.w) * 0.5 + vec2(-uNotch.x, uNotch.x);
  float cut = -corner(vec2(at.x - p.x, p.y - at.y) + uNotch.y, uNotch.y);
  float r = uNotch.x - uNotch.y;
  return min(-r, max(d, cut)) + length(max(vec2(d, cut) + r, 0.0));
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
  vec2 uv = (p + uBox.xy - n * lens * 26.0) / uView + 0.5;
  vec4 c = mix(texture2D(uArt, uv), texture2D(uSharp, uv), lens * 0.75);
  // Ինչքան հետևի նկարը տարբեր է ապակու երանգից, այնքան ապակին խտանում է. վառ նկարի և թղթի վրա ապակին նույնն է երևում
  c.rgb = mix(vec3(dot(c.rgb, vec3(0.3, 0.59, 0.11))), c.rgb, 0.7);
  float far = smoothstep(0.06, 0.42, distance(c.rgb, uTint.rgb * c.a));
  float t = mix(uTint.a, 0.84, far) * (1.0 - lens * 0.5);
  c = vec4(c.rgb * (1.0 - t) + uTint.rgb * t, c.a * (1.0 - t) + t);
  c.a = min(c.a, 1.0);
  c.rgb = min(c.rgb, vec3(c.a));
  gl_FragColor = c * inside * uAlpha;
}`;

export function createGlass(gl: WebGLRenderingContext, build: Build, count: number) {
  const blur = build(FULL_VERTEX, BLUR_FRAGMENT, ["uStep"]);
  const plate = build(FULL_VERTEX, GLASS_FRAGMENT, ["uSharp", "uView", "uBox", "uTint", "uPass", "uNotch", "uAlpha", "uRound"]);
  if (!blur || !plate) return null;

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

  return {
    /** `behind`՝ նկարում է այն, ինչ ապակիների հետևում է։ Մեկ պատճենը բավական է բոլոր ապակիներին։ */
    draw(all: Glass[], layout: Layout, behind: () => void) {
      const plates = all.filter((glass) => glass.alpha > 0.004);
      if (!plates.length) return;
      const { width, height } = layout;
      const canvas = gl.canvas;
      const top = Math.min(...plates.map(({ box }) => box.top));
      const left = Math.min(...plates.map(({ box }) => box.left));
      const right = Math.max(...plates.map(({ box }) => box.left + box.width));
      const bottom = Math.max(...plates.map(({ box }) => box.top + box.height));
      // Պատճենը էկրանի որակով է (փոքր պատճենից ապակու հետևը դողում էր), բայց նկարում ենք միայն ապակիների տակի մասը
      const scale = Math.min(canvas.width / width, 2);
      fit(copy, Math.round((width * scale) / 2) * 2, Math.round((height * scale) / 2) * 2);
      fit(soft, copy.width / 2, copy.height / 2);
      fit(half, soft.width, soft.height);
      const open = (target: Sheet) => {
        const part = target.height / height;
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
        gl.viewport(0, 0, target.width, target.height);
        gl.scissor(Math.max(0, Math.floor((left - 60) * part)), Math.max(0, Math.floor((height - bottom - 60) * part)), Math.ceil((right - left + 120) * part), Math.ceil((bottom - top + 120) * part));
      };
      gl.enable(gl.SCISSOR_TEST);
      open(copy);
      gl.clear(gl.COLOR_BUFFER_BIT);
      behind();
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
      gl.enable(gl.SCISSOR_TEST); // ամեն ապակին հաշվում ենք միայն իր տեղում (ստվերի հետ), ոչ թե ամբողջ էկրանին
      const dense = canvas.width / width;
      for (const { box, tint, alpha } of plates) {
        gl.scissor(Math.floor((box.left - 40) * dense), Math.floor((height - box.top - box.height - 40) * dense), Math.ceil((box.width + 80) * dense), Math.ceil((box.height + 80) * dense));
        gl.uniform4f(at.uBox, box.left + box.width / 2 - width / 2, height / 2 - box.top - box.height / 2, box.width, box.height);
        gl.uniform1f(at.uRound, Math.min(box.round ?? 28, box.height / 2));
        gl.uniform4f(at.uTint, ...tint);
        gl.uniform2f(at.uNotch, box.notch?.size ?? 0, box.notch?.round ?? 0);
        gl.uniform1f(at.uAlpha, alpha);
        gl.uniform1f(at.uPass, 2);
        fill();
        gl.uniform1f(at.uPass, 1);
        gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
        fill();
        gl.uniform1f(at.uPass, 0);
        gl.blendFunc(gl.ONE, gl.ONE);
        fill();
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.disable(gl.SCISSOR_TEST);
    },
  };
}

// Ինչ է անում այս ֆայլը. նկարում է ապակիները (հետևի նկարը երևում է մի քիչ մշուշված)։
