// 3D շարժիչը (WebGL) մեկն է ամբողջ ցուցափեղկի համար. առարկան փոխելիս այն մնում է, որ հեռախոսը ամեն անգամ զրոյից չսկսի։
import { ACESFilmicToneMapping, PMREMGenerator, SRGBColorSpace, WebGLRenderer, type Texture } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { startLevel } from "./quality";

export type Engine = { renderer: WebGLRenderer; room: Texture; free: () => void };
/** Այսքան ժամանակ սպասում է հաջորդ առարկային, հետո հիշողությունն ազատվում է։ */
const KEEP = 4000;
let spare: Engine | null = null, timer = 0;

function create(): Engine {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  // Սխալների ստուգումը ստիպում է սպասել ամեն shader-ի. պետք է միայն մշակելիս
  renderer.debug.checkShaderErrors = import.meta.env?.DEV ?? false;
  renderer.domElement.className = "vessel-canvas";
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(new RoomEnvironment(), 0.04, 0.1, 100, startLevel(renderer) < 2 ? { size: 128 } : {});
  pmrem.dispose();
  return { renderer, room: target.texture, free() { target.dispose(); renderer.dispose(); renderer.forceContextLoss(); } };
}

export function takeEngine(): Engine {
  window.clearTimeout(timer);
  const engine = spare ?? create();
  spare = null;
  return engine;
}

export function returnEngine(engine: Engine) {
  engine.renderer.domElement.remove();
  // Շարժիչը վթարվել է (հիշողությունը չի հերիքել) կամ մյուսն արդեն սպասում է. այս մեկը պետք չէ
  if (spare || engine.renderer.getContext().isContextLost()) { engine.free(); return; }
  spare = engine;
  timer = window.setTimeout(() => { spare?.free(); spare = null; }, KEEP);
}

let works: boolean | null = null;
/** Արդյոք բրաուզերը 3D ունի (ստուգվում է մեկ անգամ, որ ավելորդ WebGL չբացվի)։ */
export function webglAvailable() {
  if (works !== null) return works;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    works = Boolean(gl);
  } catch { works = false; }
  return works;
}

// Ինչ է անում այս ֆայլը. պահում է սպասքի միակ WebGL շարժիչը և սենյակի արտացոլանքը. կանչում են viewer.ts-ը և gallery.tsx-ը։
