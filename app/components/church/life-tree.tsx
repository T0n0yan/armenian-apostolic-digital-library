// «Ի՞նչ անել, երբ…»՝ կենաց ծառի վրա (/church/v2). 8 ճյուղ, ամեն մեկի վրա մեկ կետ։ Ծառը «աճում է», երբ երևում է էկրանին,
// հետո ճյուղերը մեղմ օրորվում են։ Նկարները՝ public/life-tree/ (scripts/life-tree/build.mjs), շարժումը՝ միայն CSS (life-tree.css)։
import { useLayoutEffect, type CSSProperties } from "react";
import { Link } from "react-router";
import { situationTiles, type SituationItem, type SituationTile } from "../church-hub";
import { LIFE_TREE } from "../../data/life-tree-layout";
import "./life-tree.css";

type Layout = (typeof LIFE_TREE)["v" | "h"];
type Piece = { src: string; x: number; y: number; w: number; h: number };

/**
 * Աճի մեկնարկը. այս session-ում արդեն աճած է՝ միանգամից ամբողջական, այլապես սպասում է, մինչև ծառը երևա։
 * Նույն ֆունկցիան աշխատում է inline script-ով (մինչև React-ը) և useLayoutEffect-ով (էջից էջ անցնելիս)։
 */
function startLifeTree() {
  const root = document.documentElement, key = "church-life-tree";
  if (root.dataset.lifeTree === "wait" || root.dataset.lifeTree === "run") return; // արդեն սկսված է այս էջում
  let grown = false;
  try { grown = sessionStorage.getItem(key) === "1"; } catch { /* գաղտնի ռեժիմ */ }
  if (grown || root.dataset.motion === "reduced" || !("IntersectionObserver" in window)) { root.dataset.lifeTree = "grown"; return; }
  root.dataset.lifeTree = "wait";
  const tree = document.querySelector(".lt");
  if (!tree) return;
  const watch = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    watch.disconnect();
    root.dataset.lifeTree = "run";
    try { sessionStorage.setItem(key, "1"); } catch { /* */ }
  }, { threshold: 0.12 });
  watch.observe(tree);
}

const place = ({ x, y, w, h }: Omit<Piece, "src">): CSSProperties => ({ left: `${x}cqw`, top: `${y}cqw`, width: `${w}cqw`, height: `${h}cqw` });
const Img = ({ src }: { src: string }) => <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />;

function Box({ tile, index, style }: { tile: SituationTile; index: number; style: CSSProperties }) {
  const { to, title, Icon } = tile;
  return (
    <Link to={to} className="lt-box" style={style}>
      <span className="lt-num" aria-hidden="true">{index + 1}</span>
      <Icon aria-hidden="true" className="lt-icon" strokeWidth={1.8} />
      <span className="lt-title font-noto font-semibold">{title}</span>
    </Link>
  );
}

/** Մեկ դասավորությունը (v՝ հեռախոս, h՝ համակարգիչ)։ */
function Tree({ layout, tiles, name }: { layout: Layout; tiles: SituationTile[]; name: "v" | "h" }) {
  return (
    <div className={`lt-frame lt-${name}`}>
      <div className="lt-stage" style={{ height: `${layout.height}cqw` }}>
        {layout.branches.map((branch, order) => {
          const tile = tiles[branch.index];
          const style = { ...place(branch), "--o": order, "--pivot": `${branch.pivot[0]}% ${branch.pivot[1]}%` } as CSSProperties;
          const box = branch.box;
          return (
            <div key={branch.index} className="lt-branch" style={style}>
              <div className="lt-sway"><Img src={branch.src} /></div>
              {tile ? <Box tile={tile} index={branch.index} style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%` }} /> : null}
            </div>
          );
        })}
        <div className="lt-trunk" style={place(layout.trunk)}><div className="lt-grow"><Img src={layout.trunk.src} /></div></div>
        <div className="lt-crown" style={place(layout.crown)}><div className="lt-sway"><Img src={layout.crown.src} /></div></div>
      </div>
    </div>
  );
}

/** «Ի՞նչ անել, երբ…» 8 կետերը՝ կենաց ծառի ճյուղերին։ */
export function LifeTree({ items }: { items: SituationItem[] }) {
  const tiles = situationTiles(items);
  // էջից էջ անցնելիս inline script-ը չի աշխատում, ուստի նույնը անում ենք այստեղ
  useLayoutEffect(() => {
    startLifeTree();
    return () => {
      // էջից դուրս գալիս. աճածը մնում է աճած, չսկսվածը՝ նորից կսպասի
      const root = document.documentElement;
      if (root.dataset.lifeTree === "run") root.dataset.lifeTree = "grown";
      else if (root.dataset.lifeTree === "wait") delete root.dataset.lifeTree;
    };
  }, []);
  return (
    <div className="lt">
      {/* մինչև ծառը. որ առաջին նկարման ժամանակ ծառը արդեն ճիշտ վիճակում լինի (առանց թարթման) */}
      <script dangerouslySetInnerHTML={{ __html: `(${startLifeTree.toString()})()` }} />
      <div className="-mx-3.5 min-[560px]:-mx-6 min-[720px]:hidden"><Tree layout={LIFE_TREE.v} tiles={tiles} name="v" /></div>
      <div className="hidden min-[720px]:block"><Tree layout={LIFE_TREE.h} tiles={tiles} name="h" /></div>
    </div>
  );
}

// Ինչ է անում այս ֆայլը. /church/v2-ի կենաց ծառը (8 կետ ճյուղերին, աճ և օրորում՝ CSS)։ Կանչում է church-home.tsx-ը։
