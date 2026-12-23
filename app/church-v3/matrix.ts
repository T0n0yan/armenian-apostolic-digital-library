import type { ArtId } from "./art";
import type { Layout, Pose } from "./layout";

/** `crop`՝ պատկերի որ մասն է երևում լայնությամբ և բարձրությամբ (1՝ ամբողջը)։ */
export type Plane = { id: ArtId; size: { width: number; height: number }; crop: [number, number]; pose: Pose; along: [x: number, y: number]; turn: number; color: number; alpha: number; zoom: number; float: number; lit: number; radius: number };

type Mat = Float32Array;
const multiply = (a: ArrayLike<number>, b: ArrayLike<number>, out: Mat = new Float32Array(16)): Mat => {
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += a[k * 4 + row] * b[col * 4 + k];
    out[col * 4 + row] = sum;
  }
  return out;
};

export const cameraDistance = (height: number) => height * 3.9; // հեռու տեսախցիկ՝ մեղմ հեռանկար

export function planeMatrix(layout: Layout, plane: Plane): Mat {
  const { pose, along, turn } = plane;
  const depth = cameraDistance(layout.height);
  const near = depth * 0.05;
  const far = depth * 8;
  const projection = [
    (2 * depth) / layout.width, 0, 0, 0,
    0, (2 * depth) / layout.height, 0, 0,
    0, 0, (far + near) / (near - far), -1,
    0, 0, (2 * far * near) / (near - far), 0,
  ];
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(pose.rx), Math.cos(pose.rx), Math.sin(pose.ry), Math.cos(pose.ry), Math.sin(pose.rz), Math.cos(pose.rz)];
  // Պտույտների հերթականությունը՝ X · Y · Z
  const group = [
    cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz, 0,
    -cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz, 0,
    sy, -sx * cy, cx * cy, 0,
    pose.x, pose.y, pose.z - depth, 1,
  ];
  const [st, ct] = [Math.sin(turn) * pose.scale, Math.cos(turn) * pose.scale];
  const local = [ct, st, 0, 0, -st, ct, 0, 0, 0, 0, pose.scale, 0, along[0], along[1], 0, 1];
  return multiply(projection, multiply(group, local));
}

/** Նկարի 4 անկյունը էկրանի px-ով (սեղմումը հասկանալու համար)։ */
export function planeCorners(layout: Layout, plane: Plane): [number, number][] {
  const m = planeMatrix(layout, plane);
  return [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].map(([a, b]) => {
    const x = a * plane.size.width;
    const y = b * plane.size.height;
    const w = m[3] * x + m[7] * y + m[15];
    return [((m[0] * x + m[4] * y + m[12]) / w + 1) * 0.5 * layout.width, (1 - (m[1] * x + m[5] * y + m[13]) / w) * 0.5 * layout.height];
  });
}

// Ինչ է անում այս ֆայլը. նկարի տեղն ու թեքությունը տարածության մեջ (մատրից) և նրա անկյունները էկրանին։
