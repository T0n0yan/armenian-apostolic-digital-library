// Եկեղեցիների գիշերային լույսը՝ ներքևից և կողքերից լուսավորող լամպեր, որոնք հաշվում է շեյդերը։
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, Mesh, Points, PointsMaterial, Raycaster,
  ShaderMaterial, Vector3, Vector4, type Group, type MeshStandardMaterial,
} from "three";
import { NIGHT_LAMPS } from "./night-lamps";

/** Ամենաշատը քանի լամպ կարող է ունենալ մեկ եկեղեցին (հեռախոսի համար էլ թեթև է)։ */
const MOST = 60;
const WARM = new Color("#ffb45e"), PANE = new Color("#ff9440");
/** Բացվածքների «ապակիները», որ գիշերը ներսից մի քիչ լուսավոր են։ */
const PANES = /^(?:dark|glass|lantern)$/u;
/** Խաչերը գիշերն էլ երևում են՝ թույլ փայլով։ */
const CROSSES = /^cross/u;

const LAMPS = `uniform vec4 lampAt[${MOST}]; uniform vec4 lampTo[${MOST}]; uniform int lampCount; uniform vec3 lampColor; varying vec3 vLampAt;`;
/** Լույսը պատին. որքան հեռու և թեք, այնքան թույլ։ `lampAt.w`՝ ուժը, `lampTo.w`՝ մինչև ուր է հասնում (մետր)։ */
const ON_WALL = `
  vec3 lampFace = inverseTransformDirection(normal, viewMatrix), lampSum = vec3(0.0);
  for (int i = 0; i < lampCount; i++) {
    vec3 way = lampAt[i].xyz - vLampAt; float far = length(way); way /= max(far, 0.001);
    float cone = smoothstep(0.1, 0.8, dot(-way, lampTo[i].xyz)), part = far / lampTo[i].w;
    lampSum += lampAt[i].w * cone * pow(max(dot(lampFace, way), 0.0), 0.7) / (1.0 + part * part * 2.0) * smoothstep(3.2, 1.2, part);
    lampSum += lampAt[i].w * 0.13 * exp(-far * far / 7.0); // անդրադարձը՝ լամպի մոտի աստիճաններին և քիվերին
  }
  reflectedLight.directDiffuse += diffuseColor.rgb * lampColor * lampSum;`;

/** Լամպերի տեղերն ու ուղղությունները ընտրված եկեղեցու համար։ */
function place(id: string, model: Group) {
  const found: { at: Vector3; to: Vector3; power: number; high: number }[] = [];
  const ray = new Raycaster(), up = new Vector3(0, 1, 0);
  const world = (x: number, y: number, z: number) => new Vector3(x, z, -y).add(model.position);
  model.updateMatrixWorld(true);
  for (const { a, u = [0], z, from = 70, high, power = 1, off = 0.9, x = 0, y = 0, open, lean = open ? 0 : 0.35 } of NIGHT_LAMPS[id] ?? []) {
    for (const angle of a) for (const side of u) {
      const turn = (angle * Math.PI) / 180, out = new Vector3(Math.cos(turn), 0, -Math.sin(turn));
      const start = world(x - side * Math.sin(turn), y + side * Math.cos(turn), z ?? 0);
      if (z === undefined) start.y = 0;
      const to = up.clone().addScaledVector(out, -lean).normalize();
      if (open) { found.push({ at: start.addScaledVector(out, from), to, power, high }); continue; }
      // Լամպն ինքն է գտնում պատը՝ դրսից դեպի կենտրոն նայելով
      ray.set(start.clone().addScaledVector(out, from).setY(start.y + 1), out.clone().negate());
      const wall = ray.intersectObject(model, true)[0];
      if (wall) found.push({ at: wall.point.addScaledVector(out, off).setY(start.y + 0.12), to, power, high });
    }
  }
  return found.slice(0, MOST);
}

/** Լամպի փայլը՝ փոքր կլոր շող։ */
function glow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!, light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, color] of [[0, "rgb(255 246 224)"], [0.18, "rgb(255 214 150 / 85%)"], [0.45, "rgb(255 170 80 / 22%)"], [1, "rgb(255 150 60 / 0%)"]] as const) light.addColorStop(at, color);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

export function createNight() {
  const uniforms = {
    lampAt: { value: Array.from({ length: MOST }, () => new Vector4()) },
    lampTo: { value: Array.from({ length: MOST }, () => new Vector4()) },
    lampCount: { value: 0 },
    lampColor: { value: WARM.clone() },
  };
  const shine = new Points(new BufferGeometry(), new PointsMaterial({ map: glow(), size: 1.5, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  // Լույսի հետքը գետնին՝ լամպերի շուրջը
  const pool = new Mesh(new CircleGeometry(1, 48), new ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: "varying vec3 vLampAt; void main() { vec4 at = modelMatrix * vec4(position, 1.0); vLampAt = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }",
    fragmentShader: `${LAMPS} void main() { float sum = 0.0; for (int i = 0; i < lampCount; i++) if (lampAt[i].y < 1.0) { vec2 way = lampAt[i].xz - vLampAt.xz; sum += lampAt[i].w * exp(-dot(way, way) / 4.0); } sum = sum / (1.6 + sum); gl_FragColor = vec4(lampColor, sum * 0.34); }`,
  }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.02;
  shine.frustumCulled = false;
  let count = 0, power = 1, shown: Group | null = null;

  const update = () => {
    uniforms.lampCount.value = power > 0 ? count : 0; // ցերեկը շեյդերը լամպերը չի հաշվում
    uniforms.lampColor.value.copy(WARM).multiplyScalar(power);
    shine.material.opacity = Math.min(1, power * 1.6);
    shine.visible = pool.visible = power > 0;
    shown?.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      const material = node.material as MeshStandardMaterial;
      const pane = PANES.test(material.name);
      if (!pane && !CROSSES.test(material.name)) return;
      material.emissive.copy(pane ? PANE : WARM);
      material.emissiveIntensity = 0.3 * Math.min(1, power * 1.5);
    });
  };

  return {
    objects: [shine, pool],
    /** Նյութին ավելացնում է լամպերի լույսը (մեկ անգամ՝ մոդելը բեռնելիս)։ */
    light(material: MeshStandardMaterial) {
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLampAt;").replace("#include <project_vertex>", "#include <project_vertex>\nvLampAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
        shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${LAMPS}`).replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n${ON_WALL}`);
      };
    },
    /** Նոր եկեղեցի. `reach`՝ նրա ամենամեծ չափը։ */
    show(id: string, model: Group, reach: number) {
      const lamps = place(id, model);
      count = lamps.length;
      shown = model;
      lamps.forEach(({ at, to, power, high }, i) => { uniforms.lampAt.value[i].set(at.x, at.y, at.z, power); uniforms.lampTo.value[i].set(to.x, to.y, to.z, high); });
      shine.geometry.setAttribute("position", new BufferAttribute(new Float32Array(lamps.flatMap(({ at }) => at.toArray())), 3));
      shine.material.size = Math.max(0.8, reach * 0.035);
      pool.scale.setScalar(reach);
      update();
    },
    /** Լամպերի ուժը (0՝ անջատված, 1՝ լրիվ). մթնշաղին դանդաղ վառվում են։ */
    power(next: number) { if (next !== power) { power = next; update(); } },
    dispose() {
      for (const { geometry, material } of [shine, pool]) { geometry.dispose(); (material as ShaderMaterial).dispose(); }
      shine.material.map?.dispose();
    },
  };
}

// Ինչ է անում այս ֆայլը. լուսավորում է եկեղեցիները մթնելիս. լամպերի տեղերը՝ night-lamps.ts-ում. կանչում է types-light.ts-ը։
