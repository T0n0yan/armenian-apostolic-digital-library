// Փայտի քանդակի կտորները՝ կոր շերտեր, տախտակներ, գնդիկներ. վերջում բոլորը մեկ մարմին են։
import { BufferGeometry, CatmullRomCurve3, ExtrudeGeometry, Float32BufferAttribute, Shape, SphereGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { TILE } from "../stone";

export type Spot = readonly [x: number, y: number];
type Band = { wide: number; high: number; z?: number; closed?: boolean; /** ակոսավոր՝ մեջտեղով գիծ */ groove?: boolean; /** ծայրերը նեղանում են մինչև այս մասը */ taper?: number; /** քանի անգամ է վեր ու վար անում՝ մյուս շերտի վրայով ու տակով */ weave?: number };

const ROUND = [[-1, 0], [-0.85, 0.62], [-0.45, 0.94], [0, 1], [0.45, 0.94], [0.85, 0.62], [1, 0]] as const;
const GROOVE = [[-1, 0], [-0.92, 0.72], [-0.6, 1], [-0.22, 0.9], [0, 0.6], [0.22, 0.9], [0.6, 1], [0.92, 0.72], [1, 0]] as const;

/** Շրջանի (կամ աղեղի) կետերը, անկյունները՝ աստիճանով։ */
export const arc = (x: number, y: number, r: number, from = 0, to = 360, count = 16): Spot[] =>
  Array.from({ length: count + 1 }, (_, i) => { const a = (from + (to - from) * i / count) * Math.PI / 180; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });

export function createRelief() {
  const parts: BufferGeometry[] = [];
  /** Շերտերի և տախտակների ուղիները՝ դրանց տակի ստվերի համար (door.ts, shade)։ */
  const paths: { spots: Spot[]; wide: number; solid?: true }[] = [];
  return {
    paths,
    band(path: readonly Spot[], { wide, high, z = 0, closed = false, groove = false, taper = 1, weave = 0 }: Band) {
      const curve = new CatmullRomCurve3(path.map(([x, y]) => new Vector3(x, y, 0)), closed, "centripetal");
      const steps = Math.min(140, Math.max(8, Math.ceil(curve.getLength() / 0.004)));
      const list = curve.getSpacedPoints(steps), profile = groove ? GROOVE : ROUND, wall = profile.length;
      const at: number[] = [], faces: number[] = [];
      list.forEach((p, i) => {
        const a = list[i ? i - 1 : closed ? steps - 1 : 0], b = list[i < steps ? i + 1 : closed ? 1 : steps];
        const long = Math.hypot(b.x - a.x, b.y - a.y) || 1, [nx, ny] = [(a.y - b.y) / long, (b.x - a.x) / long];
        const t = i / steps, half = wide / 2 * (closed ? 1 : taper + (1 - taper) * Math.min(1, 4 * Math.min(t, 1 - t)));
        const lift = weave ? high * 0.35 * Math.sin(t * Math.PI * 2 * weave) : 0;
        for (const [u, v] of profile) at.push(p.x + nx * u * half, p.y + ny * u * half, z + v * high + (v ? lift : 0));
        if (i) for (let k = 0; k < wall - 1; k++) {
          const [c, d] = [(i - 1) * wall + k, i * wall + k];
          faces.push(c, d, c + 1, d, d + 1, c + 1);
        }
      });
      const solid = new BufferGeometry();
      solid.setAttribute("position", new Float32BufferAttribute(at, 3));
      solid.setIndex(faces);
      solid.computeVertexNormals();
      parts.push(solid);
      paths.push({ spots: list.map((p) => [p.x, p.y]), wide });
    },
    /** Հարթ տախտակ ուրվագծով՝ թեքված եզրերով։ */
    slab(outline: readonly Spot[], high: number, z = 0, edge = 0.002) {
      const shape = new Shape();
      outline.forEach(([x, y], i) => i ? shape.lineTo(x, y) : shape.moveTo(x, y));
      const solid = new ExtrudeGeometry(shape, { depth: high - edge, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 1, curveSegments: 4 });
      solid.translate(0, 0, z);
      parts.push(solid);
      paths.push({ spots: [...outline, outline[0]], wide: 0.002, solid: true });
    },
    dome(x: number, y: number, r: number, high: number, z = 0) {
      const ball = new SphereGeometry(1, 14, 5, 0, Math.PI * 2, 0, Math.PI / 2);
      ball.rotateX(Math.PI / 2).scale(r, r, high).translate(x, y, z);
      parts.push(ball);
    },
    build() {
      const flat = parts.map((part) => {
        const out = part.index ? part.toNonIndexed() : part;
        for (const name of Object.keys(out.attributes)) if (name !== "position" && name !== "normal") out.deleteAttribute(name);
        return out;
      });
      const whole = mergeGeometries(flat);
      const at = whole.attributes.position, uv: number[] = [];
      for (let i = 0; i < at.count; i++) uv.push((at.getX(i) + at.getZ(i)) / TILE, at.getY(i) / TILE); // երակները՝ ինչպես տախտակներին
      whole.setAttribute("uv", new Float32BufferAttribute(uv, 2));
      return whole;
    },
  };
}
export type Relief = ReturnType<typeof createRelief>;

// Ինչ է անում այս ֆայլը. կառուցում է փայտի քանդակի մարմինը. կանչում են door.ts-ը, cross.ts-ը և rosette.ts-ը։
