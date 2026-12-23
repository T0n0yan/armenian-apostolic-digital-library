// Փոքր WebGL շարժիչ (առանց three.js-ի)։ Նկարում է ամբողջ շարժվող էկրանը՝ ֆոն, նկարներ, վերնագիր, քարտ։
// Բոլոր ծրագրերը (shader) պատրաստվում են բացվելիս. անցման ժամանակ վիդեոքարտը նոր բան չի պատրաստում։
import type { Art, ArtId } from "./art";
import { createGlass, type Glass, type Program } from "./glass";
import type { Layout, Pose } from "./layout";

type Rgb = readonly [number, number, number];
/** `crop`՝ պատկերի որ մասն է երևում լայնությամբ և բարձրությամբ (1՝ ամբողջը)։ */
export type Plane = { id: ArtId; size: { width: number; height: number }; crop: [number, number]; pose: Pose; along: [x: number, y: number]; turn: number; color: number; alpha: number; zoom: number; float: number; lit: number; radius: number };
/** `moving`՝ շարժման մեջ է, տեղը կլորացնել պետք չէ (այլապես տառերը կցատկեն կետից կետ)։ */
export type Label = { id: ArtId; left: number; top: number; color: Rgb; alpha: number; moving: boolean };
/** Ներքևից վերև. `under`՝ նկարների տակ, `glass`՝ հեռախոսի ապակիները (նկարների վրա), `over`՝ միայն նկարների վրա (եզրագիծը), `free`՝ ամեն ինչի վրա։ */
export type Scene = { glass: Glass[]; under: Label[]; planes: Plane[]; over: Label[]; free: Label[] };
export type Frame = Scene & { pointer: [number, number]; light: number };

const PLANE_VERTEX = `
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

const PLANE_FRAGMENT = `
precision highp float;
uniform sampler2D uArt;
uniform float uColor, uAlpha, uZoom, uShift, uLight, uReach;
uniform vec2 uPointer, uSize, uCrop;
uniform float uRadius;
varying vec2 vUv;
void main() {
  // Կլոր անկյուններ՝ ինչպես կայքի քարտերը
  vec2 corner = abs(vUv - 0.5) * uSize - uSize * 0.5 + uRadius;
  float rim = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - uRadius;
  float inside = 1.0 - smoothstep(-0.6, 0.6, rim);
  if (inside <= 0.0) discard;
  vec2 uv = (vUv - 0.5) * uCrop / uZoom + 0.5 + vec2(0.0, uShift);
  vec3 c = texture2D(uArt, uv).rgb;
  c = mix(dot(c, vec3(0.3, 0.59, 0.11)) * vec3(1.1, 1.0, 0.86), c, uColor); // տաք, թղթի երանգով մոխրագույն
  c += (1.0 - smoothstep(0.0, uReach, distance(gl_FragCoord.xy, uPointer))) * uLight;
  gl_FragColor = vec4(c, 1.0) * uAlpha * inside;
}`;

const LABEL_VERTEX = `
attribute vec2 a;
uniform vec4 uBox;
varying vec2 vUv;
void main() {
  vUv = a + 0.5;
  gl_Position = vec4(uBox.xy + vUv * uBox.zw, 0.0, 1.0);
}`;

const LABEL_FRAGMENT = `
precision highp float;
uniform sampler2D uArt;
uniform vec3 uTint;
uniform float uAlpha;
varying vec2 vUv;
void main() {
  float ink = texture2D(uArt, vUv).a * uAlpha;
  gl_FragColor = vec4(uTint * ink, ink);
}`;

type Mat = Float32Array;
const multiply = (a: ArrayLike<number>, b: ArrayLike<number>, out: Mat = new Float32Array(16)): Mat => {
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[col * 4 + k];
    out[col * 4 + row] = sum;
  }
  return out;
};

export const cameraDistance = (height: number) => height * 3.9; // հեռու տեսախցիկ՝ մեղմ հեռանկար

export function planeMatrix(layout: Layout, plane: Plane): Mat {
  const { pose, along, turn } = plane;
  const depth = cameraDistance(layout.height);
  const near = depth * 0.05;
  const far = depth * 8;
  const projection = [
    (2 * depth) / layout.width, 0, 0, 0,
    0, (2 * depth) / layout.height, 0, 0,
    0, 0, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ];
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(pose.rx), Math.cos(pose.rx), Math.sin(pose.ry), Math.cos(pose.ry), Math.sin(pose.rz), Math.cos(pose.rz)];
  // Պտույտների հերթականությունը՝ X · Y · Z
  const group = [
    cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, 0,
    -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, 0,
    sy, -sx * cy, cx * cy, 0,
    pose.x, pose.y, pose.z - depth, 1,
  ];
  const [st, ct] = [Math.sin(turn) * pose.scale, Math.cos(turn) * pose.scale];
  const local = [ct, st, 0, 0, -st, ct, 0, 0, 0, 0, pose.scale, 0, along[0], along[1], 0, 1];
  return multiply(projection, multiply(group, local));
}

/** Նկարի 4 անկյունը էկրանի px-ով (սեղմումը հասկանալու համար)։ */
export function planeCorners(layout: Layout, plane: Plane): [number, number][] {
  const m = planeMatrix(layout, plane);
  return [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].map(([a, b]) => {
    const x = a * plane.size.width;
    const y = b * plane.size.height;
    const w = m[3] * x + m[7] * y + m[15];
    return [((m[0] * x + m[4] * y + m[12]) / w + 1) * 0.5 * layout.width, (1 - (m[1] * x + m[5] * y + m[13]) / w) * 0.5 * layout.height];
  });
}

const COLUMNS = 32;
type Stored = { texture: WebGLTexture; art: Omit<Art, "image"> };

export function createRenderer(canvas: HTMLCanvasElement, paint: (id: ArtId) => Art | null) {
  const options: WebGLContextAttributes = { alpha: true, antialias: true, depth: false, stencil: true, powerPreference: "high-performance" };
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
    const first = build(PLANE_VERTEX, PLANE_FRAGMENT, ["uMatrix", "uSize", "uBend", "uColor", "uAlpha", "uZoom", "uShift", "uLight", "uReach", "uPointer", "uRadius", "uCrop"]);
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
    gl.enable(gl.STENCIL_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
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

  /** `onPlanes`՝ միայն նկարների վրա (եզրագիծը), թղթի վրա չի երևում։ */
  function drawLabels(list: Label[], layout: Layout, onPlanes: boolean) {
    if (!list.length) return;
    gl.stencilFunc(onPlanes ? gl.EQUAL : gl.ALWAYS, 1, 1);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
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
    gl.stencilFunc(gl.ALWAYS, 1, 1);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    gl.useProgram(planes.program);
    gl.uniform2f(planes.at.uPointer, frame.pointer[0] * ratio, (layout.height - frame.pointer[1]) * ratio);
    gl.uniform1f(planes.at.uReach, Math.max(canvas.width, canvas.height) * 0.4);
    for (const plane of list) {
      const entry = plane.alpha > 0.003 ? artFor(plane.id) : null;
      if (!entry) continue;
      // Գրեթե թափանցիկ նկարի վրա վերնագիրը մնում է լիքը, ոչ թե եզրագիծ
      gl.stencilOp(gl.KEEP, gl.KEEP, plane.alpha < 0.3 ? gl.KEEP : gl.REPLACE);
      gl.bindTexture(gl.TEXTURE_2D, entry.texture);
      gl.uniformMatrix4fv(planes.at.uMatrix, false, planeMatrix(layout, plane));
      gl.uniform2f(planes.at.uSize, plane.size.width, plane.size.height);
      gl.uniform2f(planes.at.uCrop, plane.crop[0], plane.crop[1]);
      gl.uniform1f(planes.at.uRadius, plane.radius);
      gl.uniform1f(planes.at.uBend, plane.pose.bend);
      gl.uniform1f(planes.at.uColor, plane.color);
      gl.uniform1f(planes.at.uAlpha, plane.alpha);
      gl.uniform1f(planes.at.uZoom, plane.zoom);
      gl.uniform1f(planes.at.uShift, plane.float);
      gl.uniform1f(planes.at.uLight, frame.light * plane.lit);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);
    }
  }

  return {
    setup,
    /** Տեքստի բարձրությունը առանց լուսանցքի։ */
    tall(id: ArtId) {
      const entry = artFor(id);
      return entry ? entry.art.height - entry.art.pad * 2 : null;
    },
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
      gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      drawLabels(frame.under, layout, false);
      drawPlanes(frame.planes, layout, frame);
      if (frame.glass.length) {
        gl.disable(gl.STENCIL_TEST);
        for (const plate of frame.glass) glass?.draw(plate, layout, () => drawPlanes(frame.planes, layout, frame));
        gl.enable(gl.STENCIL_TEST);
      }
      drawLabels(frame.over, layout, true);
      drawLabels(frame.free, layout, false);
    },
  };
}

export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;

// Ինչ է անում այս ֆայլը. նկարում է v3-ի ամբողջ շարժվող էկրանը մեկ canvas-ի վրա։
