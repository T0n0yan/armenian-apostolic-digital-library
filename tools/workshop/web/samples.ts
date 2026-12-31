// Պատրաստի օրինակներ՝ նույն «խելոք դնելով» հավաքված, որ մարդը դատարկ էջից չսկսի։ Իրական եկեղեցի չեն։
import { everySide, mirror, row } from "./copies";
import { add } from "./place";
import type { Part, Space, V3 } from "./types";

class Maker {
  parts: Part[] = [];
  last = "";
  add(space: Space, type: string, view = 0, on?: string, more?: Partial<Part>) { const made = add(this.parts, space, type, view, on, more); this.parts = made.parts; return (this.last = made.id); }
  do(step: { parts: Part[]; id: string } | null) { if (step) this.parts = step.parts; return this; }
}
/** Ներսը. խորանը արևելյան պատին է (−z), դուռը՝ արևմտյան։ */
const inside = (m: Maker, size: V3) => {
  const room = m.add("in", "room", 0, undefined, { size });
  m.add("in", "vault", 0, room);
  m.add("in", "apse", 0, room);
  m.add("in", "bema", 0, room, { at: [0, 0, -size[2] / 2 + 1.6], size: [Math.min(6, size[0] - 0.4), 0.9, 3] });
  m.add("in", "altar", 0, room, { at: [0, 0.9, -size[2] / 2 - 0.4] });
  m.add("in", "door-in", 180, room);
  const light = m.add("in", "window-in", 90, room);
  m.do(row(m.parts, light, 3));
  for (const part of m.parts.filter((one) => one.type === "window-in")) m.do(mirror(m.parts, part.id));
};
function small() {
  const m = new Maker(), wall = m.add("out", "wall", 0, undefined, { size: [7, 5.5, 11] });
  m.add("out", "base", 0, wall);
  m.add("out", "gable", 0, wall);
  m.add("out", "door", 0, wall);
  const light = m.add("out", "window", 90, wall);
  m.do(row(m.parts, light, 3));
  for (const part of m.parts.filter((one) => one.type === "window")) m.do(mirror(m.parts, part.id));
  m.add("out", "belfry");
  m.add("out", "cross");
  inside(m, [6.2, 5.2, 10.2]);
  return m.parts;
}
function domed() {
  const m = new Maker(), look = "mixed";
  const long = m.add("out", "wall", 0, undefined, { size: [8, 8, 17], look }), wide = m.add("out", "wall", 0, undefined, { size: [14, 8, 8], look, at: [0, 0, 0] });
  for (const wall of [long, wide]) m.add("out", "gable", 0, wall);
  m.add("out", "door", 0, long);
  m.add("out", "window", 90, wide);
  m.do(mirror(m.parts, m.last));
  const drum = m.add("out", "drum", 0, undefined, { size: [6, 8, 6], look });
  const light = m.add("out", "window", 0, drum, { size: [0.6, 2.2, 0.4] });
  m.do(everySide(m.parts, light));
  m.add("out", "cone", 0, drum);
  m.add("out", "cross");
  inside(m, [7.2, 7.6, 16]);
  return m.parts;
}
export const SAMPLES: readonly { id: string; name: string; text: string; make: () => Part[] }[] = [
  { id: "empty", name: "Դատարկ", text: "Սկսիր զրոյից", make: () => [] },
  { id: "small", name: "Փոքր եկեղեցի", text: "Մեկ սրահ, զանգակատուն", make: small },
  { id: "domed", name: "Գմբեթով եկեղեցի", text: "Խաչաձև, կենտրոնում՝ գմբեթ", make: domed },
];

// Ինչ է անում այս ֆայլը. հավաքում է պատրաստի օրինակները. կանչում է home.tsx-ը։
