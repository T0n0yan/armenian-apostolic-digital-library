// Ի՞նչն է ծածկված վերևից. կամարների ու քիվերի տակ ո՛չ անձրև է հասնում, ո՛չ ձյուն։ Եկեղեցին մեկ անգամ «նկարում» ենք վերևից և պահում բարձրությունները։
import { DepthTexture, DoubleSide, Matrix4, MeshBasicMaterial, OrthographicCamera, WebGLRenderTarget, type Group, type Scene, type WebGLRenderer } from "three";

const SIZE = 1024;
/** Եկեղեցու մասերի շերտը. վերևից նկարելիս երկինքը, գետինը և կաթիլները դուրս են մնում։ */
const LAYER = 3;

export function createCover() {
  const target = new WebGLRenderTarget(SIZE, SIZE, { depthTexture: new DepthTexture(SIZE, SIZE) });
  const camera = new OrthographicCamera(), plain = new MeshBasicMaterial({ side: DoubleSide });
  camera.layers.set(LAYER);
  camera.up.set(0, 0, -1);
  /** `coverHigh`՝ նկարված բարձրությունը մետրով (խորությունը 0–1 է)։ */
  const uniforms = { coverMap: { value: target.depthTexture }, coverView: { value: new Matrix4() }, coverHigh: { value: 1 } };
  return {
    uniforms,
    shoot(renderer: WebGLRenderer, scene: Scene, model: Group, reach: number) {
      model.traverse((node) => node.layers.enable(LAYER));
      const half = reach * 0.75, high = reach * 1.2;
      Object.assign(camera, { left: -half, right: half, top: half, bottom: -half, near: 0, far: high });
      camera.position.set(0, high, 0);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      uniforms.coverView.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      uniforms.coverHigh.value = high;
      scene.overrideMaterial = plain;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      scene.overrideMaterial = null;
    },
    dispose() { target.depthTexture?.dispose(); target.dispose(); plain.dispose(); },
  };
}

// Ինչ է անում այս ֆայլը. տալիս է «ծածկի» քարտեզը քարերի շեյդերին (coat.ts). կանչում է weather-scene.ts-ը։
