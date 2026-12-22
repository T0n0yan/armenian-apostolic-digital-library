import { clamp } from "./motion";
import { PICTURE } from "./placeholder";

export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; bend: number; scale: number };
export type Layout = {
  width: number;
  height: number;
  /** Հեռախոս (կանգնած). նկարները հերթով կողքի են, ոչ թե ներքև։ */
  upright: boolean;
  plane: { width: number; height: number };
  gap: number;
  bar: number;
  /** Հեռախոսում՝ նկարի վերևի եզրը։ */
  top: number;
  rest: Pose;
  start: Pose;
  flat: Pose;
};

const ratio = PICTURE.height / PICTURE.width;

/** Բոլոր չափերը CSS px-ով են. 3D խորքը 0 կետում 1 միավորը = 1px, այդ պատճառով HTML-ն ու 3D-ն ճիշտ համընկնում են։ */
export function layoutFor(width: number, height: number): Layout {
  const upright = width < 768 ? height > width * 1.05 : width / height < 0.95;
  const planeWidth = upright ? Math.min(width * 0.86, (height * 0.4) / ratio, 640) : Math.min(width * 0.46, (height * (height < 520 ? 0.52 : 0.62)) / ratio);
  const plane = { width: planeWidth, height: planeWidth * ratio };
  const top = clamp(height * 0.16, 96, 180);
  const flat: Pose = { x: 0, y: upright ? height * 0.06 : 0, z: 0, rx: 0, ry: 0, rz: 0, bend: 0, scale: 1 };
  const rest: Pose = upright
    ? { x: 0, y: height / 2 - top - plane.height / 2, z: 0, rx: -0.16, ry: -0.42, rz: -0.03, bend: 0.045, scale: 1.02 }
    : { x: width * 0.17, y: 0, z: -height * 0.07, rx: -0.556, ry: -0.84, rz: -0.393, bend: 0.045, scale: 1.073 };
  const start: Pose = upright
    ? { ...rest, x: width * 0.5, z: -height * 0.35, ry: -1.1, scale: 0.9 }
    : { ...rest, y: -height * 0.85, z: -height * 0.3, rx: -0.95, ry: -0.35, scale: 0.9 };
  return { width, height, upright, plane, gap: upright ? plane.width * 1.07 : plane.height * 1.182, bar: upright ? 0 : 10, top, rest, start, flat };
}

// Ինչ է անում այս ֆայլը. էկրանի չափից հաշվում է նկարի չափը և 3D դիրքերը (հանգիստ, մուտք, ուղիղ)։
