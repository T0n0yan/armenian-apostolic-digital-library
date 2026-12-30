// «Սրբություններ և սպասք՝ 3D». ցուցափեղկ «Խորհրդանիշներ և եկեղեցական առարկաներ» էջում (`/church/symbols`)։
// three.js-ը բեռնվում է միայն այստեղ (dynamic import), որ մնացած էջերը չծանրանան։
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import { DoorOpen, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Corner, FullscreenButton, canvasButton } from "../church3d/canvas-tools";
import { groupTitle } from "../components/etiquette-ui";
import { ShareButton } from "../components/share-button";
import { BLOCK_VESSEL, VESSEL_GROUPS, type VesselId } from "./items";
import { graphicsTier, lowerGraphicsTier } from "../utils/graphics-tier";
import { applyTextEdits, type TextEdits } from "../utils/content-edits";
import { StageNav } from "./stage-nav";
import "./vessels.css";
import type { VesselViewer } from "./viewer";

const share = "inline-flex w-fit items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.8125rem] font-semibold text-gold-bright hover:bg-[rgb(217_181_111/12%)]";
/** Կափարիչով առարկաներ, որոնք բացվում են փակ վիճակում (բուրվառինը՝ բաց է)։ */
const LID_CLOSED: VesselId[] = ["aghavni", "masnatup2", "masnatup3", "tapanak"];
const isVessel = (value: string | null): value is VesselId => !!value && VESSEL_GROUPS.some((item) => item.variants.some((variant) => variant.id === value));
/** Փոքր քարտում երկար անունը՝ առանց փակագծի («Սուրբ Գեղարդ (Աստվածամուխ)» → «Սուրբ Գեղարդ»)։ */
const tileName = (title: string) => title.length > 22 ? title.replace(/\s*\(.*\)$/u, "") : title;
/** Բոլոր առարկաներն իրենց տարբերակներով, իրար հետևից (լիէկրանի նախորդ / հաջորդ)։ */
const ALL = VESSEL_GROUPS.flatMap((item) => item.variants.map((variant) => ({ key: item.key, id: variant.id })));
/** Ընտրված առարկան հասցեում (?item=), առանց էջը վերաբեռնելու. այդ հղումով ուղարկվածը բացում է հենց այն։ */
const remember = (next: VesselId) => {
  const url = new URL(window.location.href);
  url.searchParams.set("item", next);
  url.hash = "";
  window.history.replaceState(window.history.state, "", url);
};

export function VesselsGallery({ edits }: { edits?: TextEdits }) {
  // Տիրոջ խմբագրումները (/admin/texts, «vessel:<key>»)
  const groups = useMemo(() => applyTextEdits(VESSEL_GROUPS, edits, "vessel:", (item) => item.key), [edits]);
  const [groupKey, setGroupKey] = useState<VesselId>(ALL[0].key);
  const [id, setId] = useState<VesselId>(ALL[0].id);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [spin, setSpin] = useState(true);
  const [lidOpen, setLidOpen] = useState(true);
  /** 3D-ն ընդհատվելուց հետո նորից կառուցելու համարը, և քանի անգամ է ընդհատվել։ */
  const [attempt, setAttempt] = useState(0);
  const losses = useRef(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<VesselViewer | null>(null);
  const group = groups.find((item) => item.key === groupKey) ?? groups[0];
  const variant = group.variants.find((item) => item.id === id) ?? group.variants[0];
  // «Բեռնվում է»-ն միանգամից (սեղմելու պահին), որ մարդը տեսնի՝ ինչ-որ բան է կատարվում։
  const show = (next: VesselId) => { remember(next); if (next !== id) { setLoading(true); setId(next); } };
  const pick = (key: VesselId) => { setGroupKey(key); show(key); };
  const at = Math.max(0, ALL.findIndex((item) => item.id === id));
  const step = (by: -1 | 1) => { const next = ALL[(at + by + ALL.length) % ALL.length]; setGroupKey(next.key); show(next.id); };

  // Հղումից եկած առարկան (/church/symbols?item=burvar, հին՝ #censer)՝ բացում է այն և բեմը բերում էկրան
  // (նաև երբ մարդը արդեն այս էջում է և որոնումից ընտրում է մեկ այլ առարկա)
  const { hash, search, key } = useLocation();
  useEffect(() => {
    const item = new URLSearchParams(search).get("item");
    const target = isVessel(item) ? item : BLOCK_VESSEL[decodeURIComponent(hash.slice(1))];
    if (!target) return;
    const owner = VESSEL_GROUPS.find((item) => item.key === target || item.variants.some((variant) => variant.id === target));
    if (owner) setGroupKey(owner.key);
    // «Բեռնվում է»-ն դնում է դիտիչի effect-ը, երբ առարկան իսկապես փոխվում է
    setId(target);
    cardRef.current?.scrollIntoView({ block: "center" });
  }, [hash, search, key]);

  // Ընտրվածը միշտ երևում է տակի շարքում, մեջտեղում (եկեղեցու ներսից, հղումից կամ սլաքով եկած առարկան էլ)
  useEffect(() => {
    const strip = stripRef.current, tile = strip?.querySelector("[aria-selected='true']");
    if (!strip || !tile) return;
    const box = strip.getBoundingClientRect(), own = tile.getBoundingClientRect();
    strip.scrollBy({ left: own.left + own.width / 2 - box.left - box.width / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [groupKey]);

  useEffect(() => {
    let cancelled = false, retry = 0;
    const again = () => { if (!cancelled) setAttempt((now) => now + 1); };
    const onReturn = () => { if (document.visibilityState === "visible") { document.removeEventListener("visibilitychange", onReturn); again(); } };
    setFailed(false); setLoading(true); setSpin(true); setLidOpen(!LID_CLOSED.includes(id));
    // Հեռախոսը 3D չի քաշում (graphics-tier.ts)՝ լուսանկար, առանց 3D կոդը բեռնելու
    if (graphicsTier() === "off") { setFailed(true); setLoading(false); return; }
    import("./viewer")
      // Երկու կադր սպասել, որ «Բեռնվում է»-ն նկարվի մինչև ծանր կառուցումը (աղունիկը մի քանի վայրկյան է կառուցվում)։
      .then((mod) => new Promise<typeof mod>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(mod)))))
      .then(({ createVesselViewer, webglAvailable }) => {
        if (cancelled || !hostRef.current) return;
        if (!webglAvailable()) { setFailed(true); setLoading(false); return; }
        viewerRef.current = createVesselViewer(hostRef.current, id, {
          onReady: () => { if (!cancelled) setLoading(false); },
          onStill: () => { if (!cancelled) setSpin(false); },
          onLost: () => {
            if (cancelled) return;
            // Հետին պլանում բրաուզերն ինքն է երբեմն փակում 3D-ն. դա թուլություն չէ, վերադառնալիս նորից ենք բացում
            if (document.visibilityState !== "visible") { setLoading(true); document.addEventListener("visibilitychange", onReturn); return; }
            // Պատահական ընդհատում (վիդեոքարտը զբաղված էր)՝ նորից. երրորդից հետո՝ լուսանկար, մինչև այցի վերջը
            if (++losses.current < 3) { setLoading(true); retry = window.setTimeout(again, 700); return; }
            setFailed(true); setLoading(false);
            lowerGraphicsTier("off");
          },
        });
      }).catch(() => { if (!cancelled) { setFailed(true); setLoading(false); } });
    return () => { cancelled = true; window.clearTimeout(retry); document.removeEventListener("visibilitychange", onReturn); viewerRef.current?.dispose(); viewerRef.current = null; };
  }, [id, attempt]);

  const toggleSpin = () => { const next = !spin; setSpin(next); viewerRef.current?.setAutoRotate(next); };
  const toggleLid = () => { const toggle = viewerRef.current?.toggleLid; if (toggle) setLidOpen(toggle()); };

  return (
    <section className="mt-6 grid gap-2" aria-labelledby="vessels-3d">
      <h2 className={groupTitle} id="vessels-3d">Սրբություններ և սպասք՝ 3D</h2>
      <div ref={cardRef} className="vessel-stage paper-card relative h-[min(50svh,440px)] min-h-[300px] min-[560px]:h-[min(68svh,600px)] min-[560px]:min-h-[360px] overflow-hidden">
        {failed ? (
          <img className="absolute inset-0 m-auto max-h-[90%] max-w-[90%] object-contain" src={variant.thumb} alt={group.title} />
        ) : (
          <div ref={hostRef} className="absolute inset-0" />
        )}
        {loading ? (
          <div className="vessel-loading absolute inset-0 z-[1] grid place-content-center justify-items-center gap-3 text-[0.875rem] font-semibold text-[#f3e6cc]" role="status" aria-live="polite">
            <span className="vessel-spinner" aria-hidden="true" />
            <span>{group.title}՝ բեռնվում է…</span>
          </div>
        ) : null}
        <StageNav target={cardRef} title={group.title} note={group.variants.length > 1 ? variant.label : undefined} at={at} count={ALL.length} onStep={step} />
        <Corner at="top-right">
          <FullscreenButton target={cardRef} />
        </Corner>
        {!failed ? (
          <div className="vessel-bottom absolute right-2 bottom-2 z-[2] flex flex-wrap items-center gap-1.5">
            {id === "burvar" || LID_CLOSED.includes(id) ? (
              <button type="button" className={canvasButton} aria-label={lidOpen ? "Փակել կափարիչը" : "Բացել կափարիչը"} title={lidOpen ? "Փակել կափարիչը" : "Բացել կափարիչը"} onClick={toggleLid}>
                <DoorOpen aria-hidden="true" size={16} />
              </button>
            ) : null}
            <button type="button" className={canvasButton} aria-label="Հեռացնել" title="Հեռացնել" onClick={() => { setSpin(false); viewerRef.current?.zoom(1 / 1.6); }}>
              <ZoomOut aria-hidden="true" size={16} />
            </button>
            <button type="button" className={canvasButton} aria-label="Մոտեցնել" title="Մոտեցնել" onClick={() => { setSpin(false); viewerRef.current?.zoom(1.6); }}>
              <ZoomIn aria-hidden="true" size={16} />
            </button>
            <button type="button" className={canvasButton} aria-label={spin ? "Կանգնեցնել պտույտը" : "Պտտել"} title={spin ? "Կանգնեցնել պտույտը" : "Պտտել"} onClick={toggleSpin}>
              {spin ? <Pause aria-hidden="true" size={16} /> : <Play aria-hidden="true" size={16} />}
            </button>
            <button type="button" className={canvasButton} aria-label="Սկզբնական տեսք" title="Սկզբնական տեսք" onClick={() => viewerRef.current?.reset()}>
              <RotateCcw aria-hidden="true" size={16} />
            </button>
          </div>
        ) : null}
        <p className="vessel-hint pointer-events-none absolute bottom-3 left-3 m-0 max-w-[55%] text-[0.7188rem] leading-snug text-[rgb(243_230_204/70%)]">{id === "burvar" ? "Հպեք բուրվառին՝ կճոճվի" : "Պտտեք մատով, երկու հպումով՝ մոտենում է"}</p>
        <p className="vessel-tip" aria-hidden="true">Մեկ մատով՝ պտտել, երկուսով՝ մոտեցնել և տեղաշարժել, կրկնակի հպումով՝ մոտենալ հենց այդ տեղին</p>
      </div>

      {/* Մի քանի մոդել ունեցող առարկայի տարբերակները (մասնատուփ, նշխար, խաչվառ) */}
      {group.variants.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`${group.title}՝ տարբերակներ`}>
          {group.variants.map((item) => (
            <button key={item.id} type="button" role="radio" aria-checked={item.id === id} onClick={() => show(item.id)}
              className={`pill-link cursor-pointer ${item.id === id ? "chip-on" : ""}`}>{item.label}</button>
          ))}
        </div>
      ) : null}

      <div ref={stripRef} className="vessel-thumbs flex gap-2 overflow-x-auto px-0.5 pt-1 pb-2" role="tablist" aria-label="Ընտրել առարկան">
        {groups.map((item) => (
          <button key={item.key} type="button" role="tab" aria-selected={item.key === groupKey} onClick={() => pick(item.key)}
            className={`paper-card grid w-[116px] shrink-0 cursor-pointer justify-items-center gap-1 rounded-button p-1.5 ${item.key === groupKey ? "chip-on -translate-y-0.5 outline-2 -outline-offset-2 outline-gold/75" : ""}`}>
            <img className="h-[72px] w-full object-contain" src={item.variants[0].thumb} alt="" loading="lazy" decoding="async" />
            <span className={`line-clamp-2 text-center text-[0.8125rem] leading-tight font-semibold ${item.key === groupKey ? "text-gold-bright" : "text-ink"}`}>{tileName(item.title)}</span>
          </button>
        ))}
      </div>

      <div className="paper-panel rounded-card grid gap-1.5 px-4 py-3">
        <h3 className="m-0 font-noto text-[1.125rem] font-semibold text-ink">{group.title}</h3>
        <p className="reading-body m-0 text-[0.9062rem] leading-[1.65] text-ink">{group.text}</p>
        <ShareButton className={share} pageUrl={`/church/symbols?item=${variant.id}`} label exact />
      </div>
    </section>
  );
}

// Ինչ է անում այս ֆայլը. «Սրբություններ և սպասք՝ 3D» ցուցափեղկը (/church/symbols)՝ 3D դիտիչ, առարկաների ցանկ, տարբերակներ, նկարագրություն,
// ընտրվածի հղումը (?item=) և «Կիսվել» կոճակը։ Կանչում է church-guide.tsx-ը։
