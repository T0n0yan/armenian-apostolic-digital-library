// Եկեղեցիների դրսի տեսքի լույսը՝ ըստ ժամի. արև կամ լուսին, երկինք, գետնի ստվեր և գիշերային լամպեր։
import { CircleGeometry, Color, DirectionalLight, HemisphereLight, Mesh, ShadowMaterial, SRGBColorSpace, Vector3, type Group, type MeshStandardMaterial, type PerspectiveCamera, type Scene, type WebGLRenderer } from "three";
import { createNight } from "./night";
import { createBackdrop } from "./sky/backdrop";
import type { Rgb } from "./sky/daylight";
import { DEEP, sunOver } from "./sky/sun-path";
import { skyLight, WEATHER_ON, type Weather } from "./sky/weather";
import { createWeather } from "./sky/weather-scene";

/** Գիշերվա լույսի կողմը՝ հարավ-արևմուտքից, վերևից։ */
const MOON = new Vector3(0.85, 1.25, 0.8).normalize().toArray();
/** Որքան պետք է շարժվի արևը, որ ստվերը նորից հաշվենք (0,4°). ամեն կադրին հաշվելը հեռախոսի համար ծանր է։ */
const SHIFT = Math.cos((0.4 * Math.PI) / 180);
const paint = (to: Color, [r, g, b]: Rgb) => to.setRGB(r / 255, g / 255, b / 255, SRGBColorSpace);

/** Գետնի ստվերը. հեռվում մեղմ մարում է, որ ցածր արևի երկար ստվերը կտրուկ եզր չունենա։ */
function shadowOnGround() {
  const material = new ShadowMaterial({ color: "#1c1420" });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vFromMiddle;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFromMiddle = position.xy;");
    shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vFromMiddle;").replace("#include <tonemapping_fragment>", "gl_FragColor.a *= smoothstep(0.92, 0.3, length(vFromMiddle));\n#include <tonemapping_fragment>");
  };
  const ground = new Mesh(new CircleGeometry(1, 48), material);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  return ground;
}

/** `backdrop`՝ նկարե՞լ երկինքը (քարտերի գործիքին պետք է թափանցիկ ֆոն)։ */
export function createLight(scene: Scene, backdrop: boolean) {
  const air = new HemisphereLight(), sun = new DirectionalLight(), night = createNight(), outside = WEATHER_ON ? createWeather(scene) : null, sky = backdrop ? createBackdrop() : null;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  const ground = shadowOnGround();
  scene.add(air, sun, sun.target, ground, ...night.objects);
  if (sky) scene.add(sky.mesh);
  const way = new Vector3(), cast = new Vector3();
  let far = 40;

  return {
    /** Տվյալ եկեղեցու լույսը տվյալ պահին և եղանակին. `sunTime`՝ որ պահի արևից է ստվերը (clock.ts)։ `true`՝ ստվերը պետք է նորից հաշվել։ */
    set(id: string, time: number, sunTime: number, weather: Weather | null) {
      const at = sunOver(id, time), light = skyLight(at.height, weather);
      way.fromArray(at.height < DEEP ? MOON : sunOver(id, sunTime).way);
      way.y = Math.max(way.y, 0.04); // մայր մտնելիս էլ լույսը գետնի տակից չի գալիս
      sun.position.copy(way.normalize()).multiplyScalar(far);
      paint(sun.color, light.sun);
      sun.intensity = light.sunPower * Math.min(1, Math.abs(at.height - DEEP) / 3);
      paint(air.color, light.air);
      paint(air.groundColor, light.earth);
      air.intensity = light.airPower;
      ground.material.opacity = 0.34 * light.shadow;
      ground.visible = light.shadow > 0; // գիշերը գետնին ստվեր չկա (տիրոջ խնդրանք, 2026-12-26)
      night.power(light.lamps);
      outside?.set(weather, at.height, light);
      sky?.paint(light, Math.max(weather?.cloud ?? 0, weather?.fog ?? 0));
      if (way.dot(cast) > SHIFT) return false;
      cast.copy(way);
      return true;
    },
    /** Ամեն կադրից առաջ։ */
    before(renderer: WebGLRenderer, camera: PerspectiveCamera) { outside?.tick(renderer); sky?.fit(camera); },
    falling: () => outside?.falling() ?? false,
    /** Գիշերային լամպերի լույսն ու եղանակի հետքն ավելացնում է մոդելի նյութին։ */
    dress(material: MeshStandardMaterial) { night.light(material); outside?.dress(material); },
    /** Նոր եկեղեցի. `reach`՝ նրա ամենամեծ չափը։ */
    fit(id: string, model: Group, reach: number) {
      ground.scale.setScalar(reach * 1.6);
      far = reach * 1.9;
      cast.set(0, 0, 0);
      Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 });
      sun.shadow.camera.updateProjectionMatrix();
      night.show(id, model, reach);
      outside?.fit(model, reach);
    },
    dispose() {
      night.dispose();
      outside?.dispose();
      sky?.dispose();
      ground.geometry.dispose();
      ground.material.dispose();
      sun.dispose();
    },
  };
}

// Ինչ է անում այս ֆայլը. դնում է արևը, երկինքը, գետնի ստվերը և գիշերային լույսը ըստ ժամի. կանչում է types-viewer.ts-ը։
