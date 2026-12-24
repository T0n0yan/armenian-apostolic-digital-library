import { BufferAttribute, BufferGeometry, RepeatWrapping } from "three";
import { type Rows, type Wrap, FRONT } from "./types";

const tri = (x: number) => 1 - Math.abs(1 - 2 * (x - Math.floor(x)));

/** Գավաթի ներսը. պատը՝ մինչև floor, հետո նույն թեքությամբ սահուն կլորացող հատակ մինչև կենտրոն։ */
export function cupInside(rows: Rows, floor: number): Rows {
  const wall = rows.filter((row) => row[0] <= floor);
  const [y0, r0] = wall[wall.length - 1], [y1, r1] = wall[wall.length - 4];
  const depth = (r0 / 2) * ((y0 - y1) / (r1 - r0));
  return [...wall, ...Array.from({ length: 12 }, (_, i) => { const r = r0 * (1 - (i + 1) / 12); return [y0 + depth * (1 - (r / r0) ** 2), r]; })];
}

export function latheGeometry(rows: Rows, axis: number, w: number, h: number, scale: number, base: number, segments = 120, wrap?: Wrap, openTop = false, openBottom = false, facets?: number[]) {
  // facets [y0, n]՝ y0-ից ներքև կտրվածքը n-անկյուն է (աշտանակի հիմքը). շառավիղը՝ կողի հեռավորությունը (apothem), առջևում՝ կողը։
  const facet = (y: number, ang: number) => {
    if (!facets || y < facets[0]) return 1;
    const k = (Math.PI * 2) / facets[1];
    const d = ((((ang + k / 2) % k) + k) % k) - k / 2;
    return 1 / Math.cos(d);
  };
  // Կափարիչներ՝ վերևում և ներքևում (շառավիղ 0)։
  // Բաց անոթի վերևի տողերը նկարի բերանի էլիպսից են (փակում են բերանը որպես հարթ տանիք). կտրել։
  if (openTop) { let k = 0; while (k < rows.length - 4 && rows[k][1] < rows[k + 3][1] * 0.95) k++; rows = rows.slice(k); }
  const first = rows[0], last = rows[rows.length - 1];
  // openTop՝ բաց անոթ (խնկաման). վերևի «կափարիչ» չկա, որ ներսը երևա։
  // openBottom՝ դատարկ կափարիչ (ներքևից բաց)։
  const pts = [...(openTop ? [] : [[first[0], 0, first[2], 0]]), ...rows, ...(openBottom ? [] : [[last[0], 0, last[2], 0]])];
  const ring = segments + 1;
  const pos = new Float32Array(pts.length * ring * 3);
  const uv = new Float32Array(pts.length * ring * 2);
  // [y, r, cx] կամ [y, rձախ, cx, rաջ]՝ ասիմետրիկ (սափորի ծորակ)։
  pts.forEach(([y, rl, cx = axis, rr = rl], i) => {
    for (let j = 0; j < ring; j++) {
      // Կարը (seam)՝ հետևում, որ առջևում նորմալները հարթ լինեն։
      const t = Math.PI + (j / segments) * Math.PI * 2;
      const s = Math.sin(t);
      // Նկարի կողքերը (եզրի մոտ) ուժեղ ձգվում են. առջևի ±FRONT°-ը՝ ճշգրիտ, մնացածը՝ նույն հատվածի հայելին։
      let a = Math.atan2(s, Math.cos(t));
      const sign = Math.sign(a) || 1; a = Math.abs(a);
      let phi = a <= FRONT ? a : FRONT * (Math.PI - a) / (Math.PI - FRONT);
      let sgn = sign;
      // Հայելային գոտիներ [y0, y1, P°, cx, kձախ, kաջ]. ամեն գոտում նկարի առջևի [-P/2, P/2]-ը հերթով ուղիղ և հայելային,
      // հայելու գծերը՝ նախշի սիմետրիայի առանցքներում (չափված նկարում), ուստի նախշը շուրջբոլորը առանց կարի է կպնում։
      const band = wrap?.mirror?.find((b) => y >= b[0] && y < b[1]) ?? (wrap?.mirror && (y < wrap.mirror[0][0] ? wrap.mirror[0] : wrap.mirror[wrap.mirror.length - 1]));
      if (band && band.length > 6) {
        // Ուղիղ կրկնություն [start, start+P] պատուհանով (ասիմետրիկ նախշ՝ կողքից նկարված հրեշտակ). նկարի x-ը՝
        // հանգույցներից [անկյուն, մաս·r] (sin-ով միջարկում), կարերը՝ հարթ կողերի վրա։
        const P = band[2], start = band[6], x = (a * sign * 180) / Math.PI;
        const dd = start + ((((x - start) % P) + P) % P);
        const kn = band.slice(7);
        let n = 0;
        while (n < kn.length - 4 && dd > kn[n + 2]) n += 2;
        const s0 = Math.sin((kn[n] * Math.PI) / 180), s1 = Math.sin((kn[n + 2] * Math.PI) / 180);
        const f = (Math.sin((dd * Math.PI) / 180) - s0) / (s1 - s0);
        const ratio = kn[n + 1] + f * (kn[n + 3] - kn[n + 1]);
        const rm = (rl + rr) / 2 + ((rr - rl) / 2) * s;
        const q = (i * ring + j) * 2, k = (i * ring + j) * 3;
        pos[k] = rm * s * scale;
        pos[k + 1] = (base - y) * scale;
        pos[k + 2] = rm * Math.cos(t) * scale;
        uv[q] = (band[3] + ratio * (rl + rr) / 2) / w;
        uv[q + 1] = 1 - y / h;
        continue;
      }
      if (band) {
        const P = band[2], x = (a * sign * 180) / Math.PI;
        const m = (((x + P / 2) % (2 * P)) + 2 * P) % (2 * P);
        const d = P / 2 - Math.abs(m - P);
        const rr0 = (rl + rr) / 2 * (d < 0 ? band[4] : band[5]);
        const q = (i * ring + j) * 2, k = (i * ring + j) * 3;
        pos[k] = ((rl + rr) / 2 + ((rr - rl) / 2) * s) * s * scale;
        pos[k + 1] = (base - y) * scale;
        pos[k + 2] = ((rl + rr) / 2 + ((rr - rl) / 2) * s) * Math.cos(t) * scale;
        uv[q] = (band[3] + rr0 * Math.sin((Math.abs(d) * Math.PI) / 180) * Math.sign(d)) / w;
        uv[q + 1] = 1 - y / h;
        continue;
      }
      if (wrap?.period) {
        // Կրկնվող նախշ (խնկամանի անցքեր). նկարի առջևի մեկ պարբերությունը հավասարաչափ կրկնվում է ամբողջ շրջանով։
        const deg = (a * sign * 180) / Math.PI, P = wrap.period;
        const c0 = wrap.center ?? 0, d = c0 + ((((deg - c0 + P / 2) % P) + P) % P) - P / 2;
        phi = Math.abs((d * Math.PI) / 180); sgn = Math.sign(d) || 1;
      } else if (wrap?.front) {
        // Առջևը՝ [front0, front1] իրական, հետևը՝ մաքուր զարդանախշի շերտ (առանց մեդալիոնի կրկնության)։
        const deg = (a * sign * 180) / Math.PI, [f0, f1] = wrap.front, strip = wrap.strip ?? 12, reps = wrap.reps ?? 3;
        // Կարը (երկու շերտերի հանդիպումը)՝ -90°-ում, բռնակի կողմում, որտեղ քիչ է երևում։
        let d = deg;
        if (deg > f1 || deg < -90) {
          const ang = deg > f1 ? deg - f1 : deg + 360 - f1;
          d = f1 - strip * tri((ang / (270 - f1)) * reps);
        } else if (deg < f0) d = f0 + strip * tri(((f0 - deg) / (f0 + 90)) * 0.5);
        phi = Math.abs((d * Math.PI) / 180); sgn = Math.sign(d) || 1;
      }
      if (facets && y >= facets[0]) {
        // Ութանկյուն հիմք. ամեն կող՝ սիմետրիկ (նկարի առջևի կողի աջ կեսը և նրա հայելին), ուստի նախշը կենտրոնում է,
        // իսկ անկյուններում երկու հարևան կողերը նույն սյունակն են վերցնում՝ առանց կարի։
        const P = 360 / facets[1], deg = (a * sign * 180) / Math.PI, d = ((((deg + P / 2) % P) + P) % P) - P / 2;
        phi = Math.abs((d * Math.PI) / 180); sgn = 1;
      }
      const r = ((rl + rr) / 2 + ((rr - rl) / 2) * s) * facet(y, a * sign);
      const ruv = ((rl + rr) / 2 + ((rr - rl) / 2) * Math.sin(phi) * sgn) * facet(y, phi * sgn);
      const k = (i * ring + j) * 3;
      pos[k] = r * s * scale;
      pos[k + 1] = (base - y) * scale;
      pos[k + 2] = r * Math.cos(t) * scale;
      const q = (i * ring + j) * 2;
      // 0.94՝ եզրի մոտ ֆոնի պիքսելներ չվերցնելու համար։
      // tile՝ «փաթաթված» շերտ (նախշի մեկ պարբերություն, լույսը հավասարեցված). u-ն անընդհատ է, RepeatWrapping։
      uv[q] = wrap?.tile && wrap.period ? ((t * 180) / Math.PI - (wrap.center ?? 0) + wrap.period / 2) / wrap.period : (cx + ruv * 0.96 * Math.sin(phi) * sgn) / w;
      uv[q + 1] = 1 - y / h;
    }
  });
  const index: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * ring + j, b = a + 1, c = a + ring, d = c + 1;
      index.push(a, c, b, b, c, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

// Ինչ է անում այս ֆայլը. պտտման մարմին՝ նկարի պրոֆիլից. կանչում են lathe.ts-ը և candle.ts-ը։
