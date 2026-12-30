// Տեսարանի նկարիչը (WebGL2). լույսերի նկարները գումարվում են, վրան՝ էջերը, կազմը, կրակը, ծուխը
import type { Flame } from "./candles";
import { createParts, loadImage, type Program } from "./gl-parts";
import { bibleImage, type Kind, type LitSet, loadView, pageToScreen, placeView, type Placing, type Point, toScreen, type View } from "./stage-view";

export type Lights = { day: number; moon: number; candles: number[]; exposure: number };
type Texture = WebGLTexture | null;
export type Drawing = {
  lights: Lights; left: Texture; right: Texture;
  leaves: Array<{ t: number; front: Texture; back: Texture }>;
  /** Կազմի բացվածքը 0..1, null՝ չկա։ */
  cover: number | null;
  /** Փակ գրքի նկարի ուժը [ձախ, աջ]։ */
  shut: [number, number] | null;
  flames: Flame[] | null;
  time: number;
};
const SUN = [-1.3, 0.75, 1.75].map((n) => n / Math.hypot(1.3, 0.75, 1.75));
const NO_SHADE = [0, 1, 0, 1];

/** Թերթվող էջի ստվերը պառկած էջի վրա. side 1՝ աջ, −1՝ ձախ։ */
function leafShade(turns: number[], side: number) {
  const near = turns.map((t) => (side > 0 ? t : 1 - t)).filter((t) => t < 0.62);
  if (!near.length) return [0, 1, 0, side];
  const t = Math.max(...near);
  return [Math.cos((Math.min(1, t * 1.5) * Math.PI) / 2) * 1.02 + 0.04, 0.05 + t * 0.5, 0.5 * Math.min(1, t * 9) * (1 - Math.min(1, t / 0.62)) ** 0.8, side];
}

export type Stage = NonNullable<Awaited<ReturnType<typeof createStage>>>;

/** null՝ սարքը WebGL2 չունի. այդ դեպքում էջը ցույց է տալիս պարզ տեքստը։ */
export async function createStage(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
  if (!context) return null;
  const gl: WebGL2RenderingContext = context;
  const parts = createParts(gl);
  const cloth = parts.texture(await loadImage(bibleImage("cloth")));
  const views: Partial<Record<Kind, View>> = {};
  let view!: View;
  let at!: Placing;
  let pan = 0;

  const lightUp = (p: Program, set: LitSet) => {
    set.textures.forEach((texture, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(p.at(`T${i}`), i);
    });
    gl.uniform4f(p.at("uS"), set.scale.day, set.scale.moon, set.scale.c1, set.scale.c2);
    gl.uniform1f(p.at("uS4"), set.scale.c3);
  };
  const begin = (p: Program, { day, moon, candles, exposure }: Lights) => {
    gl.useProgram(p.program);
    gl.uniform4f(p.at("uW"), day, candles[0], candles[1], candles[2]);
    gl.uniform1f(p.at("uMoon"), moon);
    gl.uniform1f(p.at("uExp"), exposure);
    gl.uniform1f(p.at("uSoft"), 1 - day / 0.8);
    gl.uniform2f(p.at("uRes"), canvas.width, canvas.height);
  };

  function drawTable({ lights, shut }: Drawing) {
    const p = parts.table;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    begin(p, lights);
    parts.useQuad();
    const layer = (set: LitSet, [x, y, w, h]: View["table"], alpha: number[], feather: number) => {
      lightUp(p, set);
      gl.uniform4f(p.at("uImg"), (at.left - x) / w, (at.bottom - y) / h, at.width / at.scale / w, at.height / at.scale / h);
      gl.uniform4f(p.at("uAl"), alpha[0], alpha[1], -x / w, feather);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    layer(view.open, view.table, [1, 1], 0);
    if (shut) {
      if (view.closed) layer(view.closed, view.table, shut, 0);
      layer(view.crop, view.near, shut, 0.05);
    }
    gl.disable(gl.BLEND);
  }

  function drawPages({ lights, left, right, leaves, cover }: Drawing) {
    if (!right && !left && !leaves.length && cover === null) return;
    const p = parts.page;
    const v = view.camera;
    begin(p, lights);
    parts.useSheet();
    const w = at.width / at.scale;
    const h = at.height / at.scale;
    gl.uniform3f(p.at("uCam"), v.cx, v.ny, v.H);
    gl.uniform4f(p.at("uClip"), 2 / w, 2 / h, -1 - (2 * at.left) / w, -1 - (2 * at.bottom) / h);
    gl.uniform3fv(p.at("uC"), view.candles.flatMap(([x, y, z]) => [x, y, z + 0.014]));
    gl.uniform3fv(p.at("uSun"), SUN);
    const sheet = (t: number, side: number, front: Texture, back: Texture, lift: number, shade: number[]) => {
      [front, back].forEach((texture, i) => {
        gl.activeTexture(gl.TEXTURE8 + i);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.uniform1i(p.at(`I${i}`), 8 + i);
      });
      gl.uniform1f(p.at("uT"), t);
      gl.uniform1f(p.at("uSx"), side);
      gl.uniform1f(p.at("uLift"), lift);
      gl.uniform4fv(p.at("uSh"), shade);
      gl.drawElements(gl.TRIANGLES, parts.count, gl.UNSIGNED_SHORT, 0);
    };
    const turns = [...leaves.map((leaf) => leaf.t), ...(cover === null ? [] : [cover])];
    lightUp(p, view.open);
    gl.uniform4fv(p.at("uWin"), view.table);
    gl.uniform1f(p.at("uCov"), 0);
    if (right) sheet(-1, 1, right, right, 0, leafShade(turns, 1));
    if (left) sheet(-1, -1, left, left, 0, leafShade(turns, -1));
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    leaves.forEach((leaf, i) => sheet(leaf.t, 1, leaf.front, leaf.back, 0.0006 + 0.0004 * (leaf.t < 0.5 ? leaves.length - i : i), NO_SHADE));
    if (cover !== null) {
      lightUp(p, view.crop);
      gl.uniform4fv(p.at("uWin"), view.near);
      gl.uniform1f(p.at("uCov"), 1);
      sheet(cover, 1, cloth, cloth, 0, NO_SHADE);
    }
    gl.disable(gl.DEPTH_TEST);
  }

  function drawFlames({ flames, time }: Drawing) {
    if (!flames) return;
    const p = parts.flame;
    gl.useProgram(p.program);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    parts.useQuad();
    gl.uniform2f(p.at("uRes"), at.width, at.height);
    gl.uniform1f(p.at("uTime"), time);
    flames.forEach(({ a, bend, smoke, ember }, i) => {
      const [x, y, z] = view.candles[i];
      const foot = toScreen(view, at, x, y, z - 0.0035);
      const tip = toScreen(view, at, x, y, z + 0.0385);
      const long = Math.hypot(tip[0] - foot[0], tip[1] - foot[1]);
      const ux = (tip[0] - foot[0]) / long;
      const uy = (tip[1] - foot[1]) / long;
      const values = { uA: a, uBend: bend, uSm: smoke, uEm: ember, uSd: i * 17.3 + 2 };
      for (const [name, value] of Object.entries(values)) gl.uniform1f(p.at(name), value);
      gl.uniform2f(p.at("uUp"), ux, uy);
      const box = (kind: number, along: number, halfWidth: number, halfHeight: number) => {
        gl.uniform1f(p.at("uKind"), kind);
        gl.uniform4f(p.at("uBox"), foot[0] + ux * long * along, foot[1] + uy * long * along, halfWidth, halfHeight);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      if (a > 0.01) box(0, 0.45, long * 3, long * 3);
      if (a > 0.01 || ember > 0.01) box(1, 0.52, long * 0.52, long * 0.54);
      if (smoke > 0.01) box(2, 2.1, long * 0.95, long * 2.1);
    });
    gl.disable(gl.BLEND);
  }

  return {
    get kind() { return view?.kind; },
    async show(kind: Kind) { view = views[kind] ??= await loadView(kind, parts); },
    layout(width: number, height: number, ratio: number) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      at = placeView(view, width, height, pan);
    },
    setPan(value: number) {
      if (value === pan) return;
      pan = value;
      at = placeView(view, at.width, at.height, pan);
    },
    draw(drawing: Drawing) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawTable(drawing);
      drawPages(drawing);
      drawFlames(drawing);
    },
    upload: parts.texture,
    free: (texture: Texture) => gl.deleteTexture(texture),
    point: (x: number, y: number, z?: number): Point => toScreen(view, at, x, y, z),
    pagePoint: (side: number, u: number, v: number): Point => pageToScreen(view, at, side, u, v),
    /** Մոմի վերևը և ներքևը էկրանին։ */
    candle(i: number): [Point, Point] {
      const [x, y, z] = view.candles[i];
      return [toScreen(view, at, x, y, z + 0.03), toScreen(view, at, x, y, -0.02)];
    },
    destroy() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}

// Ինչ է անում այս ֆայլը. նկարում է սեղանը, գիրքը, կազմը, թերթվող էջը, կրակը և ծուխը։ Կանչում է book.ts-ը։
