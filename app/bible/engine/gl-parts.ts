// WebGL2-ի մանր գործիքներ՝ ծրագրեր, ցանց, նկարներ
import * as SHADERS from "./shaders";

export type Program = { program: WebGLProgram; at(name: string): WebGLUniformLocation | null };

function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("WebGL shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "WebGL shader");
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "WebGL program");
  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at(name) {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
      return places.get(name) ?? null;
    },
  };
}

/** Թերթի ցանցը. կռնակի մոտ ավելի խիտ է, այնտեղ թուղթը շատ է ծռվում։ */
function sheetMesh(columns = 80, rows = 24) {
  const points: number[] = [];
  const triangles: number[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= columns; i++) points.push((i / columns) ** 1.35, j / rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < columns; i++) {
      const a = j * (columns + 1) + i;
      triangles.push(a, a + 1, a + columns + 1, a + 1, a + columns + 2, a + columns + 1);
    }
  }
  return { points: new Float32Array(points), triangles: new Uint16Array(triangles) };
}

export async function loadImage(url: string) {
  const image = new Image();
  const loaded = new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Նկարը չբեռնվեց՝ ${url}`));
  });
  image.src = url;
  // Safari-ն երբեմն մերժում է decode()-ը, թեև նկարը սարքին է. այդ դեպքում բավական է, որ բեռնվել է
  await Promise.all([loaded, image.decode().catch(() => undefined)]);
  return image;
}

export function createParts(gl: WebGL2RenderingContext) {
  const buffer = (kind: number, data: Float32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>) => {
    const made = gl.createBuffer();
    gl.bindBuffer(kind, made);
    gl.bufferData(kind, data, gl.STATIC_DRAW);
    return made;
  };
  const mesh = sheetMesh();
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  const quad = buffer(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
  const sheet = buffer(gl.ARRAY_BUFFER, mesh.points);
  const index = buffer(gl.ELEMENT_ARRAY_BUFFER, mesh.triangles);
  gl.enableVertexAttribArray(0);

  return {
    table: createProgram(gl, SHADERS.BG_V, SHADERS.BG_F),
    page: createProgram(gl, SHADERS.PG_V, SHADERS.PG_F),
    flame: createProgram(gl, SHADERS.FL_V, SHADERS.FL_F),
    index,
    count: mesh.triangles.length,
    useQuad() {
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    },
    useSheet() {
      gl.bindBuffer(gl.ARRAY_BUFFER, sheet);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    },
    texture(source: TexImageSource) {
      const made = gl.createTexture();
      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, made);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return made;
    },
  };
}

// Ինչ է անում այս ֆայլը. պատրաստում է շեյդերները, թերթի ցանցը և նկարները WebGL-ի համար։ Կանչում է stage.ts-ը։
