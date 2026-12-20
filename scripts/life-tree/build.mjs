// Կենաց ծառի նկարների գեներատոր. `node scripts/life-tree/build.mjs`
// Գրում է public/life-tree/{v,h}-*.svg (ամեն մասը առանձին՝ շարժելու համար) և app/data/life-tree-layout.ts (դիրքերը՝ կադրի լայնության %)։
import { mkdirSync, writeFileSync } from "node:fs";
import { LAYOUTS } from "./layouts.mjs";

const OUT = "public/life-tree", pct = (n) => Math.round((n / 10) * 1000) / 1000; // 1000 միավոր = 100%
mkdirSync(OUT, { recursive: true });

function write(layout, part) {
  const b = part.box();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" width="${b.w}" height="${b.h}">${part.els.join("")}</svg>`;
  const src = `/life-tree/${layout.name}-${part.name}.svg`;
  writeFileSync(`public${src}`, svg);
  return { src, x: pct(b.x), y: pct(b.y), w: pct(b.w), h: pct(b.h), kb: Math.round(svg.length / 102.4) / 10 };
}

const manifest = {};
for (const layout of LAYOUTS) {
  const branches = layout.parts.map(({ index, part, pivot, box }) => {
    const img = write(layout, part);
    // pivot-ը և շրջանակը՝ ճյուղի նկարի նկատմամբ (%), որ շրջանակը օրորվի ճյուղի հետ
    const rel = (x, y) => [Math.round(((pct(x) - img.x) / img.w) * 1e4) / 100, Math.round(((pct(y) - img.y) / img.h) * 1e4) / 100];
    const [bx, by] = rel(box.x, box.y);
    return { index, ...img, pivot: rel(...pivot), box: { x: bx, y: by, w: Math.round((pct(box.w) / img.w) * 1e4) / 100, h: Math.round((pct(box.h) / img.h) * 1e4) / 100 } };
  });
  manifest[layout.name] = { height: pct(layout.height), trunk: write(layout, layout.trunk), crown: write(layout, layout.crown), branches };
  console.log(layout.name, [manifest[layout.name].trunk, manifest[layout.name].crown, ...branches].map((p) => `${p.src.split("/").pop()} ${p.kb}KB`).join(", "));
}

const strip = JSON.stringify(manifest, (k, v) => (k === "kb" ? undefined : v));
writeFileSync("app/data/life-tree-layout.ts", `// Ստեղծում է scripts/life-tree/build.mjs-ը. ձեռքով չխմբագրել։ Թվերը՝ կադրի լայնության % (cqw), ճյուղի ներսում՝ նկարի %։
export const LIFE_TREE = ${strip} as const;

// Ինչ է անում այս ֆայլը. կենաց ծառի մասերի դիրքերը։ Կանչում է components/church/life-tree.tsx-ը։
`);
