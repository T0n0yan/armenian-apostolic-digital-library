// Շարժման իներցիան. մարդը շարժում է առարկան, իսկ թեթև մասերը (բոց, բուրվառ) հետ են մնում և հետո ետ գալիս։
import { Vector3 } from "three";
import type { Bench } from "./models/bench";

/** Զսպանակ. `pull`՝ որքան արագ է ետ գալիս, `drag`՝ որքան շուտ է հանդարտվում։ */
export function springy(pull: number, drag: number, limit: number) {
  const state = { at: 0, speed: 0 };
  return (goal: number, dt: number) => {
    const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
    for (let i = 0; i < steps; i++) {
      state.speed += ((goal - state.at) * pull - state.speed * drag) * h;
      state.at = Math.max(-limit, Math.min(limit, state.at + state.speed * h));
    }
    return state.at;
  };
}

/** Որքան արագ է առարկան գնում աջ և վեր՝ դիտողի աչքով (պտտելը և տեղաշարժելը միասին)։ Ինքնապտույտը քիչ է զգացվում։ */
export function handSpeed({ controls, camera }: Bench) {
  let last = controls.getAzimuthalAngle();
  const spot = controls.target.clone(), move = new Vector3(), right = new Vector3();
  return (dt: number) => {
    const turn = controls.getAzimuthalAngle();
    let by = turn - last;
    if (by > Math.PI) by -= 2 * Math.PI; if (by < -Math.PI) by += 2 * Math.PI;
    last = turn;
    move.copy(controls.target).sub(spot);
    spot.copy(controls.target);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    if (dt <= 0) return { side: 0, up: 0 };
    return { side: (-by * 0.9 - move.dot(right) * 1.6) / dt, up: (-move.y * 1.6) / dt };
  };
}

// Ինչ է անում այս ֆայլը. ձեռքի շարժումից եկող իներցիան. կանչում են models/flame.ts-ը և models/censer.ts-ը։
