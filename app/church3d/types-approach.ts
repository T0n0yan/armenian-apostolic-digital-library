// Մոտենալը դրսի տեսքում. կանգնում ենք այն պատի առաջ, որին ցույց է տալիս մկնիկը կամ մատները, և չենք անցնում միջով։
import { Raycaster, Vector2, Vector3, type Object3D, type PerspectiveCamera } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

/** Ամենամոտը (մետր). այդտեղից դռան տառերը կարդացվում են։ */
const CLOSEST = 0.35;
/** Եթե դիմացը եկեղեցի չկա, այսքանից մոտ չենք գնում։ */
const EMPTY = 6;

/** `model`՝ հիմա բացված եկեղեցին։ Պտույտի կենտրոնը տեղափոխում ենք պատի խորության վրա, հայացքի ուղղությունը չի փոխվում։ */
export function watchApproach(host: HTMLElement, camera: PerspectiveCamera, controls: OrbitControls, model: () => Object3D | null) {
  const ray = new Raycaster(), look = new Vector3(), fingers = new Map<number, { x: number; y: number }>();
  const cast = (now: Object3D, x: number, y: number) => {
    ray.setFromCamera(new Vector2(x, y), camera);
    return ray.intersectObject(now, true)[0]?.point;
  };
  const settle = (x: number, y: number) => {
    const now = model(), box = host.getBoundingClientRect();
    if (!now || !controls.enableZoom) return;
    const under = cast(now, ((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2);
    // Երկնքի կամ գետնի վրա է՝ մոտենում ենք էկրանի մեջտեղին, ոչ թե դատարկ տեղ
    const wall = under ?? cast(now, 0, 0);
    controls.zoomToCursor = Boolean(under);
    controls.minDistance = wall ? CLOSEST : EMPTY;
    if (!wall) return;
    camera.getWorldDirection(look);
    controls.target.copy(camera.position).addScaledVector(look, Math.max(CLOSEST, wall.sub(camera.position).dot(look)));
  };
  const wheel = (event: WheelEvent) => { if (event.deltaY < 0) settle(event.clientX, event.clientY); };
  const down = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (fingers.size !== 2) return;
    const [a, b] = [...fingers.values()];
    settle((a.x + b.x) / 2, (a.y + b.y) / 2);
  };
  const up = (event: PointerEvent) => fingers.delete(event.pointerId);
  // capture՝ որ OrbitControls-ից առաջ լինի
  host.addEventListener("wheel", wheel, { capture: true, passive: true });
  host.addEventListener("pointerdown", down, true);
  for (const name of ["pointerup", "pointercancel"] as const) window.addEventListener(name, up);
  return () => {
    host.removeEventListener("wheel", wheel, true);
    host.removeEventListener("pointerdown", down, true);
    for (const name of ["pointerup", "pointercancel"] as const) window.removeEventListener(name, up);
  };
}

// Ինչ է անում այս ֆայլը. թույլ է տալիս մոտենալ եկեղեցու պատին՝ առանց միջով անցնելու. կանչում է types-viewer.ts-ը։
