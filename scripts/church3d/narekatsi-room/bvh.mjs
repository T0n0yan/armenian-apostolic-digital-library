// Ճառագայթի հատումը եռանկյունների հետ՝ արագ ծառով (BVH)։

/** `tri`՝ 9 թիվ ամեն եռանկյունու համար։ Վերադարձնում է `cast`՝ մոտակա եռանկյունու համարը կամ −1 (`any`՝ առաջին պատահածը)։ */
export function createBvh(tri) {
  const count = tri.length / 9, order = Uint32Array.from({ length: count }, (_, i) => i), mid = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) mid[i * 3 + k] = (tri[i * 9 + k] + tri[i * 9 + 3 + k] + tri[i * 9 + 6 + k]) / 3;
  const box = new Float32Array(count * 12), left = new Int32Array(count * 2), size = new Int32Array(count * 2);
  let used = 0;
  (function build(from, to) {
    const id = used++, b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], c = [...b];
    for (let i = from; i < to; i++) {
      const t = order[i];
      for (let k = 0; k < 9; k++) { const v = tri[t * 9 + k], a = k % 3; if (v < b[a]) b[a] = v; if (v > b[a + 3]) b[a + 3] = v; }
      for (let a = 0; a < 3; a++) { const v = mid[t * 3 + a]; if (v < c[a]) c[a] = v; if (v > c[a + 3]) c[a + 3] = v; }
    }
    box.set(b, id * 6);
    const span = [0, 1, 2].map((a) => c[a + 3] - c[a]), axis = span.indexOf(Math.max(...span));
    if (to - from <= 4 || span[axis] < 1e-6) { left[id] = from; size[id] = to - from; return id; }
    const part = order.slice(from, to).sort((p, q) => mid[p * 3 + axis] - mid[q * 3 + axis]), half = (from + to) >> 1;
    order.set(part, from);
    build(from, half);
    left[id] = -build(half, to); // ձախ ճյուղը միշտ id + 1-ն է
    return id;
  })(0, count);

  const stack = new Int32Array(128);
  return function cast(ox, oy, oz, dx, dy, dz, far, any) {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let top = 0, best = -1, near = far;
    stack[top++] = 0;
    while (top) {
      const id = stack[--top], b = id * 6;
      let t0 = (box[b] - ox) * ix, t1 = (box[b + 3] - ox) * ix, lo = Math.min(t0, t1), hi = Math.max(t0, t1);
      t0 = (box[b + 1] - oy) * iy; t1 = (box[b + 4] - oy) * iy; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      t0 = (box[b + 2] - oz) * iz; t1 = (box[b + 5] - oz) * iz; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1));
      if (hi < Math.max(lo, 0) || lo > near) continue;
      if (!size[id]) { stack[top++] = -left[id]; stack[top++] = id + 1; continue; }
      for (let i = left[id]; i < left[id] + size[id]; i++) {
        const k = order[i] * 9, ax = tri[k], ay = tri[k + 1], az = tri[k + 2];
        const e1x = tri[k + 3] - ax, e1y = tri[k + 4] - ay, e1z = tri[k + 5] - az, e2x = tri[k + 6] - ax, e2y = tri[k + 7] - ay, e2z = tri[k + 8] - az;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-12) continue;
        const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t > 1e-4 && t < near) { near = t; best = order[i]; if (any) return best; }
      }
    }
    return best;
  };
}

// Ինչ է անում այս ֆայլը. գտնում է, թե ճառագայթը ինչի է դիպչում. կանչում է bake.mjs-ը։
