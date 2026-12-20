// Բրաուզերի էջ, որը 3D մոդելից նկարում է մագաղաթի մասերը առանձին թափանցիկ նկարներով (render-sprites.mjs-ը բացում է այն)։
// Կայքում 3D չկա. այնտեղ այս նկարները շարժվում են միայն CSS transform-ով (ցանկացած հեռախոսում սահուն)։
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MIN_SPAN, paperLayout } from "./model/paper";
import { createParchmentScroll } from "./model/scroll";
import { PAPER_LENGTH } from "./model/texture";

type Orientation = "h" | "v";
const SHAPE = {
  h: { maxSpan: 0.74, height: 0.29, anchored: false, tilt: 7, widthPx: 1752 },
  v: { maxSpan: 0.84, height: 0.44, anchored: true, tilt: 0, widthPx: 1075 },
};
const extent = (height: number) => ({ min: -(height / 2 + 0.1065), max: height / 2 + 0.1265 });

export type Sprite = { name: string; x: number; y: number; w: number; h: number; data: string };

async function render(orientation: Orientation) {
  const shape = SHAPE[orientation];
  const vertical = orientation === "v";
  const ends = extent(shape.height);
  const mid = (ends.max + ends.min) / 2;
  const frameW = vertical ? ends.max - ends.min + 0.03 : shape.maxSpan + 0.1;
  const frameH = vertical ? shape.maxSpan + 0.1 : ends.max - ends.min + 0.04;
  const ppm = shape.widthPx / frameW;
  const W = shape.widthPx, H = Math.round(frameH * ppm);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffeccc, 0x3a2614, 0.55));
  const key = new THREE.DirectionalLight(0xffdcaa, 1.8); key.position.set(0.5, 0.9, 1.3); scene.add(key);
  const fill = new THREE.DirectionalLight(0xb9c8ff, 0.35); fill.position.set(-1, 0.3, 0.6); scene.add(fill);

  const tilt = THREE.MathUtils.degToRad(shape.tilt);
  const top = vertical ? shape.maxSpan / 2 + 0.06 : frameH / 2 + mid;
  const cx = vertical ? mid : 0;
  const camera = new THREE.OrthographicCamera(cx - frameW / 2, cx + frameW / 2, top, top - frameH, 0.01, 10);
  camera.position.set(0, Math.sin(tilt) * 2, Math.cos(tilt) * 2); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();

  const open = paperLayout(1, shape.maxSpan, shape.anchored);
  const holder = new THREE.Group();
  if (vertical) holder.rotation.z = -Math.PI / 2;
  scene.add(holder);
  const scroll = await createParchmentScroll(renderer, {
    maxSpan: shape.maxSpan, height: shape.height, anchored: shape.anchored,
    sealTurn: vertical ? Math.PI / 2 : 0, ribbonRadius: Math.max(open.rL, open.rR) + 0.0012,
  });
  holder.add(scroll.group);
  scroll.setOpen(1);
  holder.updateMatrixWorld(true);

  const names = ["paper-front", "paper-back", "roller-left", "roller-right", "ribbon-loop", "tail-left", "tail-right", "seal-left", "seal-right"];
  const objects = Object.fromEntries(names.map((name) => [name, scroll.group.getObjectByName(name)!]));
  const papers = [objects["paper-front"], objects["paper-back"]] as THREE.Mesh[];
  const grid = papers[0].userData.grid as { segments: number; rows: number };
  const seg = (s: number) => Math.round((s / PAPER_LENGTH) * grid.segments);
  const iL = seg((PAPER_LENGTH - shape.maxSpan) / 2), iR = seg((PAPER_LENGTH + shape.maxSpan) / 2);
  const range = (from: number, to: number) => { for (const paper of papers) paper.geometry.setDrawRange(from * grid.rows * 6, (to - from) * grid.rows * 6); };

  const crop = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  const shot = (name: string, show: string[], paper?: [number, number]): Sprite => {
    for (const key of names) objects[key].visible = false;
    // կնիքի խումբը (ծայրերի և կեսերի ծնողը) միշտ տեսանելի, ներսում՝ միայն պետքը
    scroll.group.getObjectByName("seal")!.visible = true;
    for (const key of show) objects[key].visible = true;
    if (paper) { for (const p of papers) p.visible = true; range(paper[0], paper[1]); }
    renderer.render(scene, camera);
    crop.canvas.width = W; crop.canvas.height = H;
    crop.clearRect(0, 0, W, H); crop.drawImage(renderer.domElement, 0, 0);
    const pixels = crop.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (pixels[(y * W + x) * 4 + 3] > 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);
    const out = document.createElement("canvas"); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext("2d")!.drawImage(crop.canvas, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return { name, x: x0, y: y0, w: out.width, h: out.height, data: out.toDataURL("image/webp", 0.84) };
  };

  const sprites = [
    shot("paper", [], [iL, iR]),
    shot("roller-a", ["roller-left"], [0, iL + 1]),
    shot("roller-b", ["roller-right"], [iR - 1, grid.segments]),
    shot("ribbon", ["ribbon-loop"]),
    shot("tails", ["tail-left", "tail-right"]),
    shot("seal-left", ["seal-left"]),
    shot("seal-right", ["seal-right"]),
  ];
  // Թղթի բաց մասի ուղղանկյունը (տեքստի համար) և գլանների տեղաշարժը փակ վիճակում (px)
  const project = (x: number, y: number) => new THREE.Vector3(x, y, open.rL).applyMatrix4(holder.matrixWorld).project(camera);
  const a = project(open.xL, -shape.height / 2), b = project(open.xR, shape.height / 2);
  const px = (v: THREE.Vector3) => ({ x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H });
  const pa = px(a), pb = px(b);
  const paper = { x: Math.min(pa.x, pb.x), y: Math.min(pa.y, pb.y), w: Math.abs(pb.x - pa.x), h: Math.abs(pb.y - pa.y) };
  const travel = (shape.maxSpan - MIN_SPAN) * ppm;
  return { width: W, height: H, paper, travel, sprites };
}

(window as unknown as { renderSprites: typeof render }).renderSprites = render;

// Ինչ է անում այս ֆայլը. 3D մոդելից նկարում է մագաղաթի մասերը (թուղթ, գլաններ, ժապավեն, կնիք)։ Բացում է render-sprites.mjs-ը։
