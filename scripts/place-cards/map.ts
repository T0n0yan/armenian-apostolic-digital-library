// Քարտի ձախ կողմի քարտեզը (SVG)՝ սահման, մարզեր, Սևան, բոլոր սրբավայրերը և նշված տեղը։
import { ARMENIA_BORDER, ARMENIA_BOUNDS } from "../../app/utils/armenia-border";
import { ARMENIA_REGIONS } from "../../app/utils/armenia-regions";
import SEVAN from "./sevan.json";

type Point = [number, number];
type Ring = readonly (readonly number[])[];
export type Spot = { id: string; latitude: number; longitude: number };

// Քարտեզը 100 միավոր բարձր է, լայնությունը՝ Հայաստանի լայնության աստիճանով ուղղված
const [[south, west], [north]] = ARMENIA_BOUNDS;
const SCALE = 100 / (north - south), STRETCH = Math.cos(40.1 * Math.PI / 180), TOP = 50, LEFT = 48, ZOOM = 5.12;
const place = (latitude: number, longitude: number): Point => [(longitude - west) * STRETCH * SCALE, (north - latitude) * SCALE];

/** Պարզեցնում է գիծը (Դուգլաս-Պոյկեր), որ SVG-ն ծանր չլինի։ */
function simplify(points: Point[], limit: number): Point[] {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)!], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let far = 0, at = 0;
  points.forEach((p, index) => {
    const distance = length < 1e-6 ? Math.hypot(p[0] - a[0], p[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length;
    if (distance > far) { far = distance; at = index; }
  });
  return far > limit ? [...simplify(points.slice(0, at + 1), limit).slice(0, -1), ...simplify(points.slice(at), limit)] : [a, b];
}

const line = (ring: Ring) => `M${simplify(ring.map(([latitude, longitude]) => place(latitude, longitude)), 0.12).map((p) => p.map((n) => n.toFixed(2)).join(" ")).join("L")}Z`;
const BORDER = (ARMENIA_BORDER as readonly Ring[]).map(line).join("");
const REGIONS = Object.values(ARMENIA_REGIONS as Record<string, readonly Ring[]>).map((rings) => ({ rings, path: rings.map(line).join("") }));
const LAKE = line(SEVAN);

/** Տեղը այս եզրագծի մե՞ջ է (ճառագայթի հատումներով)։ */
function inside({ latitude, longitude }: Spot, ring: Ring) {
  let result = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [y1, x1] = ring[i], [y2, x2] = ring[j];
    if ((y1 > latitude) !== (y2 > latitude) && longitude < (x2 - x1) * (latitude - y1) / (y2 - y1) + x1) result = !result;
  }
  return result;
}

const DAY = { land: ["#f3dfb1", "#e0c287"], own: ["#d9a850", "#bf8534"], line: "#9a6a26", lineShow: 0.42, lake: "#9fc3cf", shore: "#5d8c9b", dot: "#7d5015", dotShow: 0.5, dotSize: 0.46, edge: "#94621f", shadow: "#6d4312", shade: 0.3, pin: "#8c2f22", mark: "#fff6e2", halo: "#8c2f22" };
const NIGHT = { land: ["#4b325c", "#33203f"], own: ["#a87c43", "#7f5836"], line: "#d9b56f", lineShow: 0.34, lake: "#54709a", shore: "#a9c1de", dot: "#ffe2a3", dotShow: 0.72, dotSize: 0.42, edge: "#e0bd77", shadow: "#07030a", shade: 0.6, pin: "#ffd98a", mark: "#3a2349", halo: "#ffe3a0" };

const gradient = (id: string, [from, to]: string[]) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;

/** Քարտեզը 1200×630 քարտի վրա. նշված է `spot`-ը, նրա մարզը՝ ոսկեգույն։ */
export function mapSvg(spot: Spot, all: readonly Spot[], night: boolean) {
  const c = night ? NIGHT : DAY, [px, py] = place(spot.latitude, spot.longitude), x = LEFT + px * ZOOM, y = TOP + py * ZOOM;
  const own = REGIONS.find(({ rings }) => rings.some((ring) => inside(spot, ring)))?.path ?? "";
  const dots = all.filter(({ id }) => id !== spot.id).map((item) => place(item.latitude, item.longitude)).map(([a, b]) => `<circle cx="${a.toFixed(2)}" cy="${b.toFixed(2)}" r="${c.dotSize}"/>`).join("");
  return `<svg width="1200" height="630" style="position:absolute;inset:0"><defs>${gradient("land", c.land)}${gradient("own", c.own)}
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="9" stdDeviation="11" flood-color="${c.shadow}" flood-opacity="${c.shade}"/></filter></defs>
    <g transform="translate(${LEFT} ${TOP}) scale(${ZOOM})">
      <path d="${BORDER}" fill="url(#land)" filter="url(#shadow)"/><path d="${own}" fill="url(#own)"/>
      <g fill="none" stroke="${c.line}" stroke-opacity="${c.lineShow}" stroke-width=".24">${REGIONS.map(({ path }) => `<path d="${path}"/>`).join("")}</g>
      <path d="${LAKE}" fill="${c.lake}" stroke="${c.shore}" stroke-width=".22"/><g fill="${c.dot}" opacity="${c.dotShow}">${dots}</g>
      <path d="${BORDER}" fill="none" stroke="${c.edge}" stroke-width=".5" stroke-linejoin="round"/></g>
    <circle cx="${x}" cy="${y}" r="25" fill="${c.halo}" opacity=".24"/><circle cx="${x}" cy="${y}" r="13" fill="${c.pin}" stroke="${c.mark}" stroke-width="2.5"/>
    <path d="M${x} ${y - 7}v14M${x - 4.6} ${y - 2}h9.2" stroke="${c.mark}" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}

// Ինչ է անում այս ֆայլը. նկարում է հղման քարտի քարտեզը. կանչում է card.ts-ը։ Սահմանները կայքինն են, Սևանը (sevan.json)՝ © OpenStreetMap contributors։
