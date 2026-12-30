// Լուսանկար չունեցող սրբավայրի քարտը (1200×630). ձախից՝ քարտեզը, աջից՝ խաչը, անունը և տեղը։
import { mapSvg, type Spot } from "./map";

type Child = string | object | null;
const box = (style: object, children?: Child | Child[]) => ({ type: "div", props: { style: { display: "flex", ...style }, children } });

const DAY = { from: "#f8edd5", to: "#ecd9b3", glow: "#fffcf2", title: "#2e1c0d", note: "#6d4c1c", gold: "#a87428", site: "#7a5a2a" };
const NIGHT = { from: "#170d20", to: "#241530", glow: "#432a55", title: "#fff6e2", note: "#e8d5ae", gold: "#d9b56f", site: "#cbb487" };
const WIDTH = 540, HEIGHT = 250;

/** Ամենամեծ տառաչափը, որով անունը տեղավորվում է՝ առանց բառ կտրելու։ */
export function nameSize(name: string) {
  const words = name.split(" ");
  for (const size of [84, 76, 68, 60, 54, 48, 42]) {
    const perLine = WIDTH / (size * 0.68);
    let lines = 1, used = 0;
    for (const { length } of words) {
      if (used && used + 1 + length > perLine) { lines += 1; used = length; } else used += (used ? 1 : 0) + length;
    }
    if (words.every(({ length }) => length <= perLine) && lines * size * 1.16 <= HEIGHT) return size;
  }
  return 38;
}

const picture = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

/** Ֆոնը և քարտեզը մեկ SVG-ով, գրվածքները՝ satori-ով (տառերը դառնում են գծագիր)։ */
export function mapCardElement(place: Spot & { name: string; region: string; night: boolean }, spots: readonly Spot[]) {
  const c = place.night ? NIGHT : DAY;
  const back = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><defs>
    <linearGradient id="back" gradientUnits="userSpaceOnUse" x1="120" y1="90" x2="1080" y2="540"><stop offset="0" stop-color="${c.from}"/><stop offset="1" stop-color="${c.to}"/></linearGradient>
    <radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(888 290) scale(760 560)"><stop offset="0" stop-color="${c.glow}"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient></defs>
    <rect width="1200" height="630" fill="url(#back)"/><rect width="1200" height="630" fill="url(#glow)"/>${mapSvg(place, spots, place.night)}</svg>`;
  const cross = `<svg xmlns="http://www.w3.org/2000/svg" width="46" height="64" viewBox="0 0 46 64" fill="none" stroke="${c.gold}" stroke-linecap="round"><path d="M23 4v56M7 22h32" stroke-width="4.5"/><path d="M18 4h10M7 17v10M39 17v10M18 60h10" stroke-width="3"/></svg>`;
  return box({ width: 1200, height: 630, position: "relative", fontFamily: "Noto Serif Armenian" }, [
    { type: "img", props: { src: picture(back), width: 1200, height: 630, style: { position: "absolute", left: 0, top: 0 } } },
    box({ position: "absolute", left: 600, top: 0, width: 560, height: 630, flexDirection: "column", alignItems: "center", justifyContent: "center" }, [
      { type: "img", props: { src: picture(cross), width: 46, height: 64 } },
      box({ marginTop: 30, width: 560, justifyContent: "center", textAlign: "center", fontSize: nameSize(place.name), fontWeight: 600, lineHeight: 1.16, color: c.title }, place.name),
      box({ width: 220, height: 2, marginTop: 28, marginBottom: 22, backgroundImage: `linear-gradient(90deg, ${c.gold}00, ${c.gold}, ${c.gold}00)` }),
      // Հասցեից՝ միայն մարզն ու բնակավայրը, որ մեկ տողում տեղավորվի
      box({ width: 560, justifyContent: "center", textAlign: "center", fontSize: 32, lineHeight: 1.35, color: c.note }, place.region.split(", ").slice(0, 2).join(", ")),
    ]),
    box({ position: "absolute", left: 60, bottom: 40, fontSize: 24, color: c.site }, "Apostolic.am"),
  ]);
}

// Ինչ է անում այս ֆայլը. կազմում է քարտեզով քարտը satori-ի համար. կանչում է scripts/og-cards.ts-ը։
