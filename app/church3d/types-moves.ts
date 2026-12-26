// Տեսախցիկի շարժումները դրսի տեսքում. թռիչք դեպի մասը և պտույտ դեպի արևը։
import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { orbit, turnToSun } from "./types-camera";

type View = { eye: Vector3; at: Vector3 };

export function createMoves(camera: PerspectiveCamera, controls: OrbitControls) {
  let flight: (View & { from: Vector3; look: Vector3; begin: number }) | null = null;
  /** `rest`՝ մինչև լրիվ շրջան, որ վերջում ճակատը նորից դեպի մեզ լինի, `gone`՝ արդեն անցած անկյունը։ */
  let chase: { angle: number; rest: number; gone: number; begin: number; lasts: number; done: () => void } | null = null;

  return {
    on: () => flight !== null || chase !== null,
    goal: (): View | null => flight,
    stop() { flight = chase = null; },
    fly({ eye, at }: View) {
      chase = null;
      flight = { from: camera.position.clone(), eye, look: controls.target.clone(), at, begin: performance.now() };
    },
    /** `way`՝ դեպի արևը, երբ այն հորիզոնին է, `lasts`՝ քանի մվ-ում հասնել։ */
    toSun(way: readonly [number, number, number], lasts: number, done: () => void) {
      const angle = turnToSun(way, camera.position.clone().sub(controls.target), camera);
      flight = null;
      chase = { angle, rest: Math.abs(angle) > 1.7 ? Math.sign(angle) * 2 * Math.PI - angle : 0, gone: 0, begin: performance.now(), lasts, done };
    },
    /** Ամեն կադրից առաջ։ */
    step() {
      if (flight) {
        const t = Math.min(1, Math.max(0, (performance.now() - flight.begin) / 900)), ease = 1 - (1 - t) ** 3;
        camera.position.lerpVectors(flight.from, flight.eye, ease);
        controls.target.lerpVectors(flight.look, flight.at, ease);
        if (t === 1) flight = null;
      }
      if (chase) {
        const past = (performance.now() - chase.begin) / chase.lasts, back = MathUtils.smoothstep(past, 1.3, 2.6);
        const gone = chase.angle * MathUtils.smoothstep(past, 0, 1) + chase.rest * back;
        camera.position.copy(orbit(camera.position.clone().sub(controls.target), gone - chase.gone).add(controls.target));
        chase.gone = gone;
        if (past >= 1 && (!chase.rest || back === 1)) { const { done } = chase; chase = null; done(); }
      }
    },
  };
}

// Ինչ է անում այս ֆայլը. շարժում է տեսախցիկը սահուն. կանչում է types-viewer.ts-ը։
