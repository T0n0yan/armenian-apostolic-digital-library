// Փոքր WebGL շարժիչ (առանց three.js-ի)։ Նկարում է ամբողջ շարժվող էկրանը՝ ֆոն, նկարներ, վերնագիր, քարտ, անցման գիծ։
// Բոլոր ծրագրերը (shader) պատրաստվում են բացվելիս. անցման ժամանակ վիդեոքարտը նոր բան չի պատրաստում։
import type { Art, ArtId } from "./art";
import type { Layout, Pose } from "./layout";

type Rgb = readonly [number, number, number];
export type Plane = { id: ArtId; size: { width: number; height: number }; pose: Pose; along: [x: number, y: number]; turn: number; color: number; alpha: number; zoom: number; float: number; lit: number; radius: number };
/** `shift`՝ որքան է տեքստը սահած իր տուփից դուրս (-1 … 1)։ */
export type Label = { id: ArtId; left: number; top: number; color: Rgb; shift: number };
/** Որ մասում նկարել. ամբողջը, ծածկված մասը կամ մնացածը։ */
export type Clip = "all" | "covered" | "rest";
export type DrawLayer = { clip: Clip; planesClip?: Clip; under: Label[]; planes: Plane[]; over: Label[] };
export type Frame = { layers: DrawLayer[]; cover: number; axis: "x" | "y"; pointer: [number, number]; light: number };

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
uniform vec2 uPointer, uSize;
uniform float uRadius;
varying vec2 vUv;
void main() {
  // Կլոր անկյուններ՝ ինչպես կայքի քարտերը
  vec2 corner = abs(vUv - 0.5) * uSize - uSize * 0.5 + uRadius;
  float inside = 1.0 - smoothstep(-0.6, 0.6, length(max(corner, 0.0)) - uRadius);
  if (inside <= 0.0) discard;
  vec2 uv = (vUv - 0.5) / uZoom + 0.5 + vec2(0.0, uShift);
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
uniform float uShift;
varying vec2 vUv;
void main() {
  float y = vUv.y + uShift;
  float ink = texture2D(uArt, vec2(vUv.x, y)).a * step(0.0, y) * step(y, 1.0);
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
type Program = { program: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };
type Stored = { texture: WebGLTexture; art: Omit<Art, "image"> };

export function createRenderer(canvas: HTMLCanvasElement, paint: (id: ArtId) => Art | null) {
  const options: WebGLContextAttributes = { alpha: true, antialias: true, depth: false, stencil: true, powerPreference: "high-performance" };
  const context = (canvas.getContext("webgl2", options) ?? canvas.getContext("webgl", options)) as WebGLRenderingContext | null;
  if (!context) return null;
  const gl = context;
  const mipmaps = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
  let planes: Program;
  let labels: Program;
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
    const first = build(PLANE_VERTEX, PLANE_FRAGMENT, ["uMatrix", "uSize", "uBend", "uColor", "uAlpha", "uZoom", "uShift", "uLight", "uReach", "uPointer", "uRadius"]);
    const second = build(LABEL_VERTEX, LABEL_FRAGMENT, ["uBox", "uTint", "uShift"]);
    if (!first || !second) return false;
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

  /** Նկարելու սահմանը դնել. false՝ նկարելու տեղ չկա։ */
  function limit(clip: Clip, frame: Frame) {
    if (clip === "all") { gl.disable(gl.SCISSOR_TEST); return true; }
    const across = frame.axis === "x" ? canvas.width : canvas.height;
    const line = Math.round(across * frame.cover);
    const [from, size] = clip === "covered" ? [0, line] : [line, across - line];
    if (size <= 0) return false;
    gl.enable(gl.SCISSOR_TEST);
    if (frame.axis === "x") gl.scissor(from, 0, size, canvas.height); else gl.scissor(0, from, canvas.width, size);
    return true;
  }

  /** `onPlanes`՝ միայն նկարների վրա (եզրագիծը), թղթի վրա չի երևում։ */
  function drawLabels(list: Label[], layout: Layout, onPlanes: boolean) {
    if (!list.length) return;
    gl.stencilFunc(onPlanes ? gl.EQUAL : gl.ALWAYS, 1, 1);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
    gl.useProgram(labels.program);
    for (const label of list) {
      const entry = artFor(label.id);
      if (!entry || Math.abs(label.shift) >= 1) continue;
      const { width, height, pad } = entry.art;
      // Ամբողջ կետերի վրա, որ տառերը հստակ մնան
      const left = Math.round((label.left - pad) * ratio) / ratio;
      const top = Math.round((label.top - pad) * ratio) / ratio;
      gl.bindTexture(gl.TEXTURE_2D, entry.texture);
      gl.uniform4f(labels.at.uBox, (left / layout.width) * 2 - 1, 1 - ((top + height) / layout.height) * 2, (width / layout.width) * 2, (height / layout.height) * 2);
      gl.uniform3f(labels.at.uTint, label.color[0], label.color[1], label.color[2]);
      gl.uniform1f(labels.at.uShift, label.shift);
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
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      for (const layer of frame.layers) {
        if (limit(layer.clip, frame)) drawLabels(layer.under, layout, false);
        if (limit(layer.planesClip ?? layer.clip, frame)) drawPlanes(layer.planes, layout, frame);
        if (limit(layer.clip, frame)) drawLabels(layer.over, layout, true);
      }
    },
  };
}

export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;

// Ինչ է անում այս ֆայլը. նկարում է v3-ի ամբողջ շարժվող էկրանը մեկ canvas-ի վրա՝ կտրված անցման գծով։
