// Օգնական գծերը՝ գետնի վանդակը, մատով գծվող պատը, չափելու կետերը, ընտրվածի շրջանակը։
import { BoxGeometry, BufferGeometry, CircleGeometry, EdgesGeometry, Float32BufferAttribute, GridHelper, Group, Line, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, ShadowMaterial, SphereGeometry } from "three";
import { rect } from "./kit";
import { outlineOf } from "./shapes-out";
import { store } from "./store";
import type { P2, Part, V3 } from "./types";

const GOLD = "#b8791c";
export class Marks {
  readonly group = new Group();
  readonly ground: Mesh;
  private grid = new GridHelper(80, 80, "#a88d62", "#cbb88f");
  private frame = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: GOLD, depthTest: false, transparent: true, opacity: 0.9 }));
  private line = new Line(new BufferGeometry(), new LineBasicMaterial({ color: "#7d3c56", depthTest: false }));
  private dots: Mesh[] = [];
  private key = "";

  constructor() {
    this.ground = new Mesh(new CircleGeometry(60, 48).rotateX(-Math.PI / 2), new ShadowMaterial({ opacity: 0.22 }));
    this.ground.receiveShadow = true;
    this.ground.position.y = -0.01;
    this.grid.position.y = -0.02;
    Object.assign(this.grid.material, { transparent: true, opacity: 0.45, depthWrite: false });
    this.frame.renderOrder = this.line.renderOrder = 5;
    this.group.add(this.ground, this.grid, this.frame, this.line);
  }

  sync(part: Part | undefined, line: readonly P2[], picks: readonly V3[]) {
    this.frame.visible = Boolean(part);
    if (part) {
      const [w, h, d] = part.size, key = `${w}|${h}|${d}|${part.points?.length ?? 0}`;
      if (key !== this.key) {
        this.key = key;
        this.frame.geometry.dispose();
        const points = part.points ? outlineOf(part) ?? rect(w, d) : null;
        this.frame.geometry = points ? new BufferGeometry().setAttribute("position", new Float32BufferAttribute(points.flatMap(([x, z], i) => { const [nx, nz] = points[(i + 1) % points.length]; return [x, 0, z, nx, 0, nz, x, h, z, nx, h, nz, x, 0, z, x, h, z]; }), 3)) : new EdgesGeometry(new BoxGeometry(w + 0.04, h + 0.04, d + 0.04).translate(0, h / 2, 0));
      }
      this.frame.position.set(...part.at);
      this.frame.rotation.y = (part.rot * Math.PI) / 180;
    }
    const spots: V3[] = line.length ? line.map(([x, z]) => [x, 0.05, z]) : [...picks];
    this.line.visible = spots.length > 1;
    this.line.geometry.dispose();
    this.line.geometry = new BufferGeometry().setAttribute("position", new Float32BufferAttribute(spots.flat(), 3));
    for (const dot of this.dots) this.group.remove(dot);
    this.dots = spots.map((spot, i) => { const dot = new Mesh(DOT, i ? PLUM : BRIGHT); dot.position.set(...spot); dot.renderOrder = 6; this.group.add(dot); return dot; });
  }
  /** Կետերը նույն չափով են երևում հեռվից և մոտիկից։ */
  scale(reach: number) { for (const dot of this.dots) dot.scale.setScalar(reach); }
}
const DOT = new SphereGeometry(1, 14, 10), PLUM = new MeshBasicMaterial({ color: "#7d3c56", depthTest: false }), BRIGHT = new MeshBasicMaterial({ color: GOLD, depthTest: false });

/** Մատով գծված կետերից՝ պատ կամ սենյակ։ */
export function finishLine() {
  const { line, space } = store.state;
  if (line.length < 3) return store.say("Պետք է առնվազն երեք անկյուն");
  const xs = line.map(([x]) => x), zs = line.map(([, z]) => z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (x1 - x0 < 0.3 || z1 - z0 < 0.3) return store.say("Շատ փոքր է։ Գծիր ավելի մեծ։");
  store.add(space === "in" ? "free-room" : "free", { points: line.map(([x, z]) => [x - cx, z - cz]), size: [x1 - x0, 6, z1 - z0], at: [cx, 0, cz] });
  store.look("all");
}

// Ինչ է անում այս ֆայլը. նկարում է օգնական գծերը. կանչում է stage.ts-ը։
