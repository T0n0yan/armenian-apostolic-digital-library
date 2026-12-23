/** Սարքը կարո՞ղ է 3D ցույց տալ։ */
export function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

// Ինչ է անում այս ֆայլը. WebGL-ի ստուգումը, առանց three.js-ը բեռնելու. կանչում են scene.ts-ը և types-stage.tsx-ը։
