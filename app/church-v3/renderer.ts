// Փոքր WebGL շարժիչ (առանց three.js-ի)։ Նկարում է ամբողջ շարժվող էկրանը՝ նկարներ, ապակիներ, վերնագիր։
// Բոլոր ծրագրերը (shader) պատրաստվում են բացվելիս. անցման ժամանակ վիդեոքարտը նոր բան չի պատրաստում։
import type { Art, ArtId } from "./art";
import { createGlass, type Glass, type Program } from "./glass";
import type { Layout } from "./layout";
import { LABEL_FRAGMENT, LABEL_VERTEX, PLANE_FRAGMENT, PLANE_VERTEX } from "./shaders";
import { planeMatrix, type Plane } from "./surface";

type Rgb = readonly [number, number, number];
/** `moving`՝ շարժման մեջ է, տեղը կլորացնել պետք չէ (այլապես տառերը կցատկեն կետից կետ)։ */
export type Label = { id: ArtId; left: number; top: number; color: Rgb; alpha: number; moving: boolean };
/** Ներքևից վերև՝ նկարներ, հեռախոսի ապակիները, վերնագրեր։ */
export type Scene = { planes: Plane[]; glass: Glass[]; titles: Label[] };
export type Frame = Scene & { pointer: [number, number]; light: number };

const COLUMNS = 32;
type Stored = { texture: WebGLTexture; art: Omit<Art, "image"> };

export function createRenderer(canvas: HTMLCanvasElement, paint: (id: ArtId) => Art | null) {
  const options: WebGLContextAttributes = { alpha: true, antialias: true, depth: false, stencil: false, powerPreference: "high-performance" };
  const context = (canvas.getContext("webgl2", options) ?? canvas.getContext("webgl", options)) as WebGLRenderingContext | null;
  if (!context) return null;
  const gl = context;
  const mipmaps = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
  let planes: Program;
  let labels: Program;
  let glass: ReturnType<typeof createGlass> = null;
  let stored = new Map<ArtId, Stored>();
  let ratio = 1;
  let budget = Infinity;

  function build(vertex: string, fragment: string, names: string[]): Program | null {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    return { program, at: Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) };
  }

  function setup() {
    const first = build(PLANE_VERTEX, PLANE_FRAGMENT, ["uMatrix", "uSize", "uBow", "uFit", "uColor", "uAlpha", "uFocus", "uLight", "uReach", "uPointer", "uRadius", "uShade", "uCrop", "uFade", "uEdge", "uRim"]);
    const second = build(LABEL_VERTEX, LABEL_FRAGMENT, ["uBox", "uTint", "uAlpha"]);
    if (!first || !second) return false;
    glass = createGlass(gl, build, (COLUMNS + 1) * 2);
    if (!glass) return false;
    planes = first;
    labels = second;
    const strip: number[] = [];
    for (let at = 0; at <= COLUMNS; at++) strip.push(at / COLUMNS - 0.5, 0.5, at / COLUMNS - 0.5, -0.5);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    stored = new Map();
    return true;
  }
  if (!setup()) return null;

  function artFor(id: ArtId) {
    const known = stored.get(id);
    if (known) return known;
    if (budget < 1) return null;
    budget -= 1;
    const made = paint(id);
    const texture = made && gl.createTexture();
    if (!texture) return null;
    const { image, ...art } = made;
    const smooth = mipmaps && !art.mask;
    const format = art.mask ? gl.ALPHA : gl.RGBA;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
    const entry = { texture, art };
    stored.set(id, entry);
    // Շարժման մեջ պատրաստվածը երևում է հաջորդ կադրից (այս կադրի տեղերը հաշվված են առանց դրա)
    return budget === Infinity ? entry : null;
  }

  function drawLabels(list: Label[], layout: Layout) {
    if (!list.length) return;
    gl.useProgram(labels.program);
    for (const label of list) {
      const entry = artFor(label.id);
      if (!entry || label.alpha < 0.004) continue;
      const { width, height, pad } = entry.art;
      // Կանգնած տառերը՝ ամբողջ կետերի վրա, որ հստակ մնան
      const snap = (value: number) => (label.moving ? value : Math.round(value * ratio) / ratio);
      const left = snap(label.left - pad);
      const top = snap(label.top - pad);
      gl.bindTexture(gl.TEXTURE_2D, entry.texture);
      gl.uniform4f(labels.at.uBox, (left / layout.width) * 2 - 1, 1 - ((top + height) / layout.height) * 2, (width / layout.width) * 2, (height / layout.height) * 2);
      gl.uniform3f(labels.at.uTint, label.color[0], label.color[1], label.color[2]);
      gl.uniform1f(labels.at.uAlpha, label.alpha);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);
    }
  }

  function drawPlanes(list: Plane[], layout: Layout, frame: Frame) {
    if (!list.length) return;
    gl.useProgram(planes.program);
    gl.uniform2f(planes.at.uPointer, frame.pointer[0] * ratio, (layout.height - frame.pointer[1]) * ratio);
    gl.uniform1f(planes.at.uReach, Math.max(canvas.width, canvas.height) * 0.4);
    for (const plane of list) {
      const entry = plane.alpha > 0.003 ? artFor(plane.id) : null;
      if (!entry) continue;
      gl.bindTexture(gl.TEXTURE_2D, entry.texture);
      gl.uniformMatrix3fv(planes.at.uMatrix, false, planeMatrix(layout, plane.corners));
      gl.uniform2f(planes.at.uSize, plane.size.width, plane.size.height);
      gl.uniform2f(planes.at.uCrop, plane.crop[0], plane.crop[1]);
      gl.uniform1f(planes.at.uRadius, plane.radius);
      gl.uniform2f(planes.at.uFocus, (plane.focus[0] - 0.5) * (1 - plane.crop[0]), (0.5 - plane.focus[1]) * (1 - plane.crop[1]));
      gl.uniform1f(planes.at.uBow, (plane.bow * 2) / layout.height);
      gl.uniform1f(planes.at.uFit, plane.fit);
      gl.uniform1f(planes.at.uShade, plane.shade);
      gl.uniform1f(planes.at.uFade, plane.fade);
      gl.uniform3f(planes.at.uRim, ...plane.rim);
      gl.uniform3f(planes.at.uEdge, layout.hero.fade.down, layout.hero.fade.side, layout.hero.fade.top);
      gl.uniform1f(planes.at.uColor, plane.color);
      gl.uniform1f(planes.at.uAlpha, plane.alpha);
      gl.uniform1f(planes.at.uLight, frame.light * plane.lit);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);
    }
  }

  return {
    setup,
    /** Քանի՞ նոր պատկեր կարելի է պատրաստել այս կադրում. շարժման մեջ քիչ, որ կադրը չուշանա։ */
    allow(count: number) { budget = count; },
    has: (id: ArtId) => stored.has(id),
    warm(id: ArtId) { budget = Infinity; if (!gl.isContextLost()) artFor(id); },
    resize(layout: Layout, pixelRatio: number) {
      ratio = pixelRatio;
      const width = Math.round(layout.width * ratio);
      const height = Math.round(layout.height * ratio);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    },
    /** Ազատել այն պատկերները, որոնք այլևս պետք չեն (հեռախոսի հիշողություն)։ */
    keep(needed: (id: ArtId) => boolean) {
      for (const [id, { texture }] of stored) if (!needed(id)) { gl.deleteTexture(texture); stored.delete(id); }
    },
    draw(layout: Layout, frame: Frame) {
      if (gl.isContextLost()) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      // Դատարկ (թափանցիկ) canvas. տակից երևում է կայքի մագաղաթը կամ մութ ֆոնը
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      drawPlanes(frame.planes, layout, frame);
      glass?.draw(frame.glass, layout, () => drawPlanes(frame.planes, layout, frame));
      drawLabels(frame.titles, layout);
    },
  };
}

export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;

// Ինչ է անում այս ֆայլը. նկարում է v3-ի ամբողջ շարժվող էկրանը մեկ canvas-ի վրա։
