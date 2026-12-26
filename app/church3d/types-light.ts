// Եկեղեցիների դրսի տեսքի լույսը՝ ցերեկ (բաց թեմա) կամ գիշեր (մուգ թեմա)։
import { CircleGeometry, DirectionalLight, HemisphereLight, Mesh, ShadowMaterial, type Group, type Scene } from "three";
import { createNight } from "./night";

export function createLight(scene: Scene) {
  const sky = new HemisphereLight(), sun = new DirectionalLight(), night = createNight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  const ground = new Mesh(new CircleGeometry(1, 48), new ShadowMaterial({ color: "#2a1608", opacity: 0.32 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(sky, sun, sun.target, ground, ...night.objects);

  /** Ցերեկը՝ արև և ստվեր։ Գիշերը՝ թույլ լուսնի լույս և եկեղեցու լամպերը, գետնին ստվեր չկա (տիրոջ խնդրանք, 2026-12-26)։ */
  const byTheme = () => {
    const dark = document.documentElement.dataset.theme === "dark";
    ground.visible = !dark;
    sky.color.set(dark ? "#8f97c2" : "#eef1f5");
    sky.groundColor.set(dark ? "#4a3440" : "#a58a6c");
    sky.intensity = dark ? 0.75 : 2.1;
    sun.color.set(dark ? "#a9b9ea" : "#fff1dc");
    sun.intensity = dark ? 0.45 : 2.7;
    night.turn(dark);
  };
  byTheme();

  return {
    byTheme,
    /** Գիշերային լամպերի լույսն ավելացնում է մոդելի նյութին։ */
    dress: night.light,
    /** Նոր եկեղեցի. `reach`՝ նրա ամենամեծ չափը։ */
    fit(id: string, model: Group, reach: number) {
      ground.scale.setScalar(reach * 1.6);
      sun.position.set(reach * 0.85, reach * 1.25, reach * 0.8); // հարավ-արևմուտքից. եկեղեցու ճակատն ու հարավային կողմը լույսի մեջ են
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 });
      sun.shadow.camera.updateProjectionMatrix();
      night.show(id, model, reach);
    },
    dispose() {
      night.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      sun.dispose();
    },
  };
}

// Ինչ է անում այս ֆայլը. դնում է արևը, գետնի ստվերը և գիշերային լույսը. կանչում է types-viewer.ts-ը։
