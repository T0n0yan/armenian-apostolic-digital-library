// Տեսախցիկի սահուն թռիչքը դրսի տեսքում՝ դեպի ընտրված մասը կամ ամբողջ եկեղեցին։
import { Vector3, type PerspectiveCamera } from "three";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";

type View = { eye: Vector3; at: Vector3 };

export function createMoves(camera: PerspectiveCamera, controls: OrbitControls) {
  let flight: (View & { from: Vector3; look: Vector3; begin: number }) | null = null;
  return {
    on: () => flight !== null,
    goal: (): View | null => flight,
    stop() { flight = null; },
    fly({ eye, at }: View) { flight = { from: camera.position.clone(), eye, look: controls.target.clone(), at, begin: performance.now() }; },
    /** Ամեն կադրից առաջ։ */
    step() {
      if (!flight) return;
      const t = Math.min(1, Math.max(0, (performance.now() - flight.begin) / 900)), ease = 1 - (1 - t) ** 3;
      camera.position.lerpVectors(flight.from, flight.eye, ease);
      controls.target.lerpVectors(flight.look, flight.at, ease);
      if (t === 1) flight = null;
    },
  };
}

// Ինչ է անում այս ֆայլը. շարժում է տեսախցիկը սահուն. կանչում է types-viewer.ts-ը։
