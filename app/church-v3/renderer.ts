// Փոքր WebGL շարժիչ՝ միայն կորացող նկարների համար (առանց three.js-ի, ~3 ԿԲ)։ Աշխատում է WebGL 1 և 2-ով։
import type { Layout, Pose } from "./layout";

export type Plane = { id: string; pose: Pose; along: [x: number, y: number]; turn: number; color: number; alpha: number; zoom: number; float: number };
/** Որ մասում նկարել. ամբողջը, ծածկված մասը կամ մնացածը։ */
export type Clip = "all" | "covered" | "rest";
export type DrawLayer = { planes: Plane[]; clip: Clip };
export type Frame = { layers: DrawLayer[]; cover: number; axis: "x" | "y"; pointer: [number, number]; light: number };

const VERTEX = `
attribute vec2 a;
uniform mat4 uMatrix;
uniform vec2 uSize;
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

const FRAGMENT = `
precision mediump float;
uniform sampler2D uPicture;
uniform float uColor, uAlpha, uZoom, uShift, uLight, uReach;
uniform vec2 uPointer;
varying vec2 vUv;
void main() {
  vec2 uv = (vUv - 0.5) / uZoom + 0.5 + vec2(0.0, uShift);
  vec3 c = texture2D(uPicture, uv).rgb;
  c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, uColor);
  float near = 1.0 - smoothstep(0.0, uReach, distance(gl_FragCoord.xy, uPointer));
  c += near * uLight;
  gl_FragColor = vec4(c * uAlpha, uAlpha);
}`;

type Mat = Float32Array;
const multiply = (a: ArrayLike<number>, b: ArrayLike<number>): Mat => {
  const out = new Float32Array(16);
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
    const x = a * layout.plane.width;
    const y = b * layout.plane.height;
    const w = m[3] * x + m[7] * y + m[15];
    return [((m[0] * x + m[4] * y + m[12]) / w + 1) * 0.5 * layout.width, (1 - (m[1] * x + m[5] * y + m[13]) / w) * 0.5 * layout.height];
  });
}

const COLUMNS = 32;

export function createRenderer(canvas: HTMLCanvasElement, picture: (id: string) => HTMLCanvasElement | null) {
  const options: WebGLContextAttributes = { alpha: true, antialias: true, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance" };
  const context = (canvas.getContext("webgl2", options) ?? canvas.getContext("webgl", options)) as WebGLRenderingContext | null;
  if (!context) return null;
  const gl = context;
  const mipmaps = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
  let uniforms: Record<string, WebGLUniformLocation | null> = {};
  let textures = new Map<string, WebGLTexture>();
  let ratio = 1;

  function setup() {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return false;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "a");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    uniforms = Object.fromEntries(["uMatrix", "uSize", "uBend", "uPicture", "uColor", "uAlpha", "uZoom", "uShift", "uLight", "uReach", "uPointer"].map((name) => [name, gl.getUniformLocation(program, name)]));
    const strip: number[] = [];
    for (let at = 0; at <= COLUMNS; at++) strip.push(at / COLUMNS - 0.5, 0.5, at / COLUMNS - 0.5, -0.5);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strip), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    textures = new Map();
    return true;
  }
  if (!setup()) return null;

  function textureFor(id: string) {
    const known = textures.get(id);
    if (known) return known;
    const source = picture(id);
    const texture = source && gl.createTexture();
    if (!texture) return null;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    textures.set(id, texture);
    return texture;
  }

  return {
    setup,
    warm: (id: string) => { if (!gl.isContextLost()) textureFor(id); },
    resize(layout: Layout, pixelRatio: number) {
      ratio = pixelRatio;
      const width = Math.round(layout.width * ratio);
      const height = Math.round(layout.height * ratio);
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    },
    /** Ազատել այն նկարները, որոնք այլևս պետք չեն (հեռախոսի հիշողություն)։ */
    keep(needed: (id: string) => boolean) {
      for (const [id, texture] of textures) if (!needed(id)) { gl.deleteTexture(texture); textures.delete(id); }
    },
    draw(layout: Layout, frame: Frame) {
      if (gl.isContextLost()) return;
      const { width, height } = canvas;
      gl.viewport(0, 0, width, height);
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.uSize, layout.plane.width, layout.plane.height);
      gl.uniform2f(uniforms.uPointer, frame.pointer[0] * ratio, (layout.height - frame.pointer[1]) * ratio);
      gl.uniform1f(uniforms.uReach, Math.max(width, height) * 0.4);
      gl.uniform1f(uniforms.uLight, frame.light);
      for (const layer of frame.layers) {
        if (layer.clip === "all") gl.disable(gl.SCISSOR_TEST);
        else {
          const across = frame.axis === "x" ? width : height;
          const line = Math.round(across * frame.cover);
          const [from, size] = layer.clip === "covered" ? [0, line] : [line, across - line];
          if (size <= 0) continue;
          gl.enable(gl.SCISSOR_TEST);
          if (frame.axis === "x") gl.scissor(from, 0, size, height); else gl.scissor(0, from, width, size);
        }
        for (const plane of layer.planes) {
          if (plane.alpha <= 0.003) continue;
          const texture = textureFor(plane.id);
          if (!texture) continue;
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.uniformMatrix4fv(uniforms.uMatrix, false, planeMatrix(layout, plane));
          gl.uniform1f(uniforms.uBend, plane.pose.bend);
          gl.uniform1f(uniforms.uColor, plane.color);
          gl.uniform1f(uniforms.uAlpha, plane.alpha);
          gl.uniform1f(uniforms.uZoom, plane.zoom);
          gl.uniform1f(uniforms.uShift, plane.float);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2);
        }
      }
    },
    destroy() {
      this.keep(() => false);
    },
  };
}

export type Renderer = NonNullable<ReturnType<typeof createRenderer>>;
// Ինչ է անում այս ֆայլը. նկարում է 3D-ում կորացած նկարները մեկ canvas-ի վրա, գունավոր կամ մոխրագույն, կտրված անցման գծով։
