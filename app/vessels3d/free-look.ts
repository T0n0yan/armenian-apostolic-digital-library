// Դիտիչի ազատ կառավարումը. մոտեցնել հենց այնտեղ, որտեղ մատն է կամ մկնիկը, տեղաշարժել, կրկնակի հպումով մոտենալ։
import { MOUSE, Raycaster, TOUCH, Vector2, Vector3, type Object3D, type PerspectiveCamera } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

type Limits = { min: number; max: number };
type Flight = { at: number; fromTarget: Vector3; fromEye: Vector3; toTarget: Vector3; toEye: Vector3 };
const FLY = 0.55;

export function freeLook(camera: PerspectiveCamera, controls: OrbitControls, canvas: HTMLElement, root: Object3D) {
  controls.enablePan = true;
  controls.screenSpacePanning = true;
  controls.zoomToCursor = true;
  controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
  controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
  let home = { target: new Vector3(), distance: 1, wide: 1, tall: 1 };
  let page: Limits = { min: 0, max: Math.PI };
  let wideOpen: Limits = page;
  let flight: Flight | null = null;
  const ray = new Raycaster(), point = new Vector2();

  const flyTo = (target: Vector3, distance: number) => {
    const way = camera.position.clone().sub(controls.target).normalize();
    flight = { at: 0, fromTarget: controls.target.clone(), fromEye: camera.position.clone(), toTarget: target.clone(), toEye: target.clone().addScaledVector(way, distance) };
  };
  const gap = () => camera.position.distanceTo(controls.target);
  /** Հպված կետը առարկայի վրա, կամ null։ */
  const touched = (event: { clientX: number; clientY: number }) => {
    const box = canvas.getBoundingClientRect();
    point.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2);
    ray.setFromCamera(point, camera);
    return ray.intersectObject(root, true).find((hit) => !hit.object.userData.shadow && hit.object.type === "Mesh" && hit.object.renderOrder < 2)?.point ?? null;
  };
  const onDouble = (event: MouseEvent) => {
    event.preventDefault();
    const at = touched(event);
    if (at && gap() > home.distance * 0.55) flyTo(at, home.distance * 0.34);
    else flyTo(home.target, home.distance);
  };
  const stop = () => { flight = null; };
  canvas.addEventListener("dblclick", onDouble);
  canvas.addEventListener("pointerdown", stop);
  canvas.addEventListener("wheel", stop, { passive: true });

  return {
    touched,
    /** Մոդելը պատրաստ է. ելման տեսքը և չափերը, որոնցից հեռու չի կարելի տանել։ */
    ready(target: Vector3, distance: number, wide: number, tall: number) {
      home = { target: target.clone(), distance, wide, tall };
      controls.minDistance = distance * 0.1;
      controls.maxDistance = distance * 1.7;
      page = { min: controls.minPolarAngle, max: controls.maxPolarAngle };
      wideOpen = { min: Math.min(page.min, page.min > 0.8 && page.min < 1.1 ? 0.62 : 0.03), max: Math.PI - 0.03 };
    },
    /** Լիէկրանում կարելի է նայել ամեն կողմից, էջում՝ մոդելի սահմանով։ */
    full(on: boolean) {
      const limits = on ? wideOpen : page;
      controls.minPolarAngle = limits.min;
      controls.maxPolarAngle = limits.max;
    },
    /** «+» և «−» կոճակները։ */
    zoom(by: number) { flyTo(controls.target, Math.min(controls.maxDistance, Math.max(controls.minDistance, gap() / by))); },
    home() { flyTo(home.target, home.distance); },
    step(dt: number) {
      if (flight) {
        flight.at = Math.min(1, flight.at + dt / FLY);
        const k = 1 - (1 - flight.at) ** 3;
        controls.target.lerpVectors(flight.fromTarget, flight.toTarget, k);
        camera.position.lerpVectors(flight.fromEye, flight.toEye, k);
        if (flight.at === 1) flight = null;
      }
      // Առարկան էկրանից չփախչի. նայելու կետը մնում է նրա սահմաններում
      const { target } = controls, keep = target.clone();
      target.x = Math.max(-home.wide, Math.min(home.wide, target.x));
      target.z = Math.max(-home.wide, Math.min(home.wide, target.z));
      target.y = Math.max(-0.1, Math.min(home.tall, target.y));
      camera.position.add(target.clone().sub(keep));
    },
    dispose() {
      canvas.removeEventListener("dblclick", onDouble);
      canvas.removeEventListener("pointerdown", stop);
      canvas.removeEventListener("wheel", stop);
    },
  };
}

// Ինչ է անում այս ֆայլը. 3D սպասքի մոտեցումը, տեղաշարժը և կրկնակի հպումը. կանչում է viewer.ts-ը։
