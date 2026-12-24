let known: boolean | undefined;

/** Սարքը կարո՞ղ է 3D ցույց տալ։ Ստուգում ենք մեկ անգամ և փորձնական canvas-ը անմիջապես ազատում (հեռախոսում դրանց թիվը սահմանափակ է)։ */
export function webglAvailable() {
  if (known) return true;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    known = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    known = false;
  }
  return known;
}

/**
 * Հեռախոսը երբեմն ազատում է 3D-ի հիշողությունը, և պատուհանը դատարկվում է։ Բրաուզերը սովորաբար ինքն է վերադարձնում
 * (`onBack`՝ նորից նկարել). եթե 3 վայրկյանում չվերադարձավ՝ `onStuck`։ Վերադարձնում է դադարեցնողը։
 */
export function watchContext(canvas: HTMLCanvasElement, onBack: () => void, onStuck?: () => void) {
  let timer = 0;
  const lost = (event: Event) => {
    event.preventDefault();
    window.clearTimeout(timer);
    if (onStuck) timer = window.setTimeout(onStuck, 3000);
  };
  const back = () => { window.clearTimeout(timer); onBack(); };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", back);
  return () => {
    window.clearTimeout(timer);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", back);
  };
}

// Ինչ է անում այս ֆայլը. WebGL-ի ստուգումը և վթարից վերականգնումը, առանց three.js-ը բեռնելու. կանչում են scene.ts-ը, types-stage.tsx-ը և types-viewer.ts-ը։
