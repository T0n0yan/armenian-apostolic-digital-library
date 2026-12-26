// Մեր սպասքի մոդելները եկեղեցու ներսում՝ թեթև տարբերակով (GLB, scripts/church3d/vessels)։ Բեռնվում են ներսը բացելիս։
import {
  Box3, CanvasTexture, CylinderGeometry, Group, Mesh, MeshLambertMaterial, MeshMatcapMaterial, Raycaster, SRGBColorSpace, Vector2, Vector3,
  type Material, type MeshStandardMaterial, type Object3D, type PerspectiveCamera,
} from "three";
import { createGlbLoader } from "./glb-loader";
import { glowPoints, type Flicker } from "./glow";
import { DOVE, type VesselPlace } from "./vessel-places";

const URLS = import.meta.glob<string>("./vessels/*.glb", { eager: true, query: "?url", import: "default" });

/** Ինչ է տալիս տեսարանը (scene.ts)։ */
export type Room = { interior: Group; camera: PerspectiveCamera; canvas: HTMLCanvasElement; stone: Material; glow: CanvasTexture; flicker: Flicker; walking: () => boolean; redraw: () => void };
/** `tap`՝ սեղմումն առարկայի վրա՞ էր (այդ դեպքում տեսարանն իր քայլելը չի անում)։ */
export type Furniture = { tap: (x: number, y: number) => boolean; dispose: () => void };

/** Արծաթի փայլը՝ մեկ փոքր նկարով (matcap). լույսի իրական հաշվարկ չկա, հեռախոսի համար թեթև է։ */
function silverShine() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const base = ctx.createLinearGradient(0, 0, 0, 128);
  for (const [at, color] of [[0, "#fffaf0"], [0.38, "#e2d9ca"], [0.52, "#8f8376"], [0.62, "#b8a995"], [1, "#6b5b4c"]] as const) base.addColorStop(at, color);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  const spot = ctx.createRadialGradient(44, 34, 0, 44, 34, 40);
  spot.addColorStop(0, "rgb(255 255 255 / 95%)");
  spot.addColorStop(1, "rgb(255 255 255 / 0%)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function placeVessels(room: Room, places: VesselPlace[], onPick: (spot: string) => void): Furniture {
  const { interior, camera, canvas } = room;
  const loader = createGlbLoader();
  const shine = silverShine(), silver = new MeshMatcapMaterial({ matcap: shine, color: "#a8a196" });
  const shown: { place: VesselPlace; group: Group; center: Vector3; tall: number }[] = [];
  let live = true;

  const dress = (model: Object3D, vessel: string) => model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const { map, color, side, alphaTest, vertexColors } = node.material as MeshStandardMaterial;
    // Նկարները մուգ են (սպասքի էջում փայլը տալիս է մեծ լույսը). այստեղ պայծառացնում ենք
    const look = { map, color: map ? color.clone().multiplyScalar(vessel === "grakal" ? 1.5 : 1.75) : color, side, alphaTest, vertexColors };
    node.material = vessel === "grakal" || (!map && color.r > 0.8 && color.b > 0.6) ? new MeshLambertMaterial(look) : new MeshMatcapMaterial({ ...look, matcap: shine });
  });
  const pole = (radius: number, height: number, y: number, z = 0) => { const mesh = new Mesh(new CylinderGeometry(radius, radius, height, 10), silver); mesh.position.set(0, y + height / 2, z); return mesh; };
  const foot = () => { const mesh = new Mesh(new CylinderGeometry(0.05, 0.16, 0.06, 20), silver); mesh.position.y = 0.03; return mesh; };

  /** Ինչի վրա է առարկան. քշոցը՝ երկար ձողի, բուրվառը՝ կախիչի, աղավնին՝ քարե պատվանդանի։ Վերադարձնում է մոդելի տակի կետը։ */
  function support(group: Group, vessel: string): [number, number] {
    if (vessel === "kshots") { group.add(foot(), pole(0.02, 1.55, 0)); return [1.5, 0]; }
    if (vessel === "burvar") {
      const arm = pole(0.012, 0.36, 0);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(0, 1.72, 0.17);
      group.add(foot(), pole(0.018, 1.73, 0), arm);
      return [0.76, 0.34];
    }
    if (vessel === DOVE.vessel) {
      for (const [radius, height, y] of [[0.24, 0.1, 0], [0.15, 0.82, 0.1], [0.22, 0.1, 0.92]]) {
        const mesh = new Mesh(new CylinderGeometry(radius, radius, height, 8), room.stone);
        mesh.position.y = y + height / 2 - DOVE.at[1];
        group.add(mesh);
      }
    }
    return [0, 0];
  }

  for (const vessel of new Set(places.map((place) => place.vessel))) {
    void loader.loadAsync(URLS[`./vessels/${vessel}.glb`]).then(({ scene: model }) => {
      if (!live) return;
      dress(model, vessel);
      const box = new Box3().setFromObject(model), size = box.getSize(new Vector3()), middle = box.getCenter(new Vector3());
      for (const place of places.filter((item) => item.vessel === vessel)) {
        const group = new Group(), copy = new Group().add(model.clone()), scale = place.height / size.y;
        const [lift, out] = support(group, vessel);
        copy.scale.setScalar(scale);
        copy.position.set(-middle.x * scale, lift - box.min.y * scale, out - middle.z * scale);
        group.add(copy);
        group.position.set(...place.at);
        group.rotation.y = (place.rot * Math.PI) / 180;
        if (vessel === "ashtanak") group.add(glowPoints([new Vector3(0, place.height + 0.03, 0)], 0.3, room.glow, room.flicker, 0.3));
        interior.add(group);
        shown.push({ place, group, center: group.localToWorld(new Vector3(0, lift + place.height / 2, out)), tall: place.height });
      }
      room.redraw();
    }).catch(() => undefined); // չբեռնվեց (կապ չկա)՝ եկեղեցին մնում է առանց այդ առարկայի
  }

  const raycaster = new Raycaster(), point = new Vector3();
  /** Մատի տակի առարկան. փոքրերի համար հպման տեղը ավելի մեծ է, քան իրենք են։ */
  function under(x: number, y: number) {
    const box = canvas.getBoundingClientRect();
    let best: (typeof shown)[number] | null = null, least = Infinity;
    for (const item of shown) {
      const away = camera.position.distanceTo(item.center);
      point.copy(item.center).project(camera);
      if (point.z > 1 || away > 26) continue;
      const half = (item.tall / 2 / away / Math.tan((camera.fov * Math.PI) / 360)) * (box.height / 2);
      const dx = Math.abs(box.left + ((point.x + 1) / 2) * box.width - x), dy = Math.abs(box.top + ((1 - point.y) / 2) * box.height - y);
      const wide = Math.max(16, half * 0.6), high = Math.max(16, half);
      if (dx > wide || dy > high) continue;
      const score = dx / wide + dy / high;
      if (score < least) { least = score; best = item; }
    }
    if (!best || !room.walking()) return best;
    // Ներսում քայլելիս՝ ոչ պատի կամ սյան միջով
    raycaster.setFromCamera(new Vector2(...point.copy(best.center).project(camera).toArray().slice(0, 2)), camera);
    const wall = raycaster.intersectObject(interior, true)[0];
    return wall && wall.distance < camera.position.distanceTo(best.center) - 0.6 ? null : best;
  }
  const tap = (x: number, y: number) => {
    const found = under(x, y);
    if (found) onPick(found.place.spot);
    return Boolean(found);
  };

  let from = { x: 0, y: 0 };
  const down = (event: PointerEvent) => { from = { x: event.clientX, y: event.clientY }; };
  // Ներսում քայլելիս սեղմումը տեսարանն է տալիս (tapWalk), վերևից՝ մենք ինքներս
  const click = (event: MouseEvent) => { if (!room.walking() && Math.hypot(event.clientX - from.x, event.clientY - from.y) < 7) tap(event.clientX, event.clientY); };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("click", click);
  return {
    tap,
    dispose() {
      live = false;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("click", click);
      shine.dispose();
      silver.dispose();
    },
  };
}

// Ինչ է անում այս ֆայլը. ներսի մոդելում դնում է մեր սպասքը և ճանաչում, թե որին են սեղմել. կանչում է scene.ts-ը (inside-stage.tsx-ի տվածով)։
