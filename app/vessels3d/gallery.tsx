// «Եկեղեցական սպասք՝ 3D». ցուցափեղկ «Խորհրդանիշներ և եկեղեցական առարկաներ» էջում (`/church/symbols`)։
// three.js-ը բեռնվում է միայն այստեղ (dynamic import), որ մնացած էջերը չծանրանան։
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";
import { DoorOpen, Pause, Play, RotateCcw } from "lucide-react";
import { Corner, FullscreenButton, canvasButton } from "../church3d/canvas-tools";
import { groupTitle } from "../components/etiquette-ui";
import { BLOCK_VESSEL, VESSEL_GROUPS, type VesselId } from "./items";
import { applyTextEdits, type TextEdits } from "../utils/content-edits";
import "./vessels.css";
import type { VesselViewer } from "./viewer";

const flag = "w-fit rounded-chip bg-[rgb(178_72_63/12%)] px-2 py-0.5 text-[11.5px] font-bold text-danger";

export function VesselsGallery({ edits }: { edits?: TextEdits }) {
  // Տիրոջ խմբագրումները (/admin/texts, «vessel:<key>»)
  const groups = useMemo(() => applyTextEdits(VESSEL_GROUPS, edits, "vessel:", (item) => item.key), [edits]);
  const [groupKey, setGroupKey] = useState<VesselId>("burvar");
  const [id, setId] = useState<VesselId>("burvar");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [spin, setSpin] = useState(true);
  const [lidOpen, setLidOpen] = useState(true);
  const cardRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<VesselViewer | null>(null);
  const group = groups.find((item) => item.key === groupKey) ?? groups[0];
  const variant = group.variants.find((item) => item.id === id) ?? group.variants[0];
  // «Բեռնվում է»-ն միանգամից (սեղմելու պահին), որ մարդը տեսնի՝ ինչ-որ բան է կատարվում։
  const show = (next: VesselId) => { if (next !== id) { setLoading(true); setId(next); } };
  const pick = (key: VesselId) => { setGroupKey(key); show(key); };

  // Որոնումից եկած հղումը (/church/symbols#censer)՝ բացում է այդ առարկան և բեմը բերում էկրան
  // (նաև երբ մարդը արդեն այս էջում է և որոնումից ընտրում է մեկ այլ առարկա)
  const { hash } = useLocation();
  useEffect(() => {
    const target = BLOCK_VESSEL[decodeURIComponent(hash.slice(1))];
    if (!target) return;
    const owner = VESSEL_GROUPS.find((item) => item.key === target || item.variants.some((variant) => variant.id === target));
    if (owner) setGroupKey(owner.key);
    // Նույն առարկան է՝ «Բեռնվում է» չդնել (դիտիչը չի վերաբեռնվի, և նշանը կմնար անվերջ)
    setId((current) => { if (current !== target) setLoading(true); return target; });
    cardRef.current?.scrollIntoView({ block: "center" });
  }, [hash]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setSpin(true); setLidOpen(id !== "aghavni" && id !== "masnatup2");
    import("./viewer")
      // Երկու կադր սպասել, որ «Բեռնվում է»-ն նկարվի մինչև ծանր կառուցումը (աղունիկը մի քանի վայրկյան է կառուցվում)։
      .then((mod) => new Promise<typeof mod>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(mod)))))
      .then(({ createVesselViewer, webglAvailable }) => {
        if (cancelled || !hostRef.current) return;
        if (!webglAvailable()) { setFailed(true); setLoading(false); return; }
        viewerRef.current = createVesselViewer(hostRef.current, id, () => { if (!cancelled) setLoading(false); });
      }).catch(() => { if (!cancelled) { setFailed(true); setLoading(false); } });
    return () => { cancelled = true; viewerRef.current?.dispose(); viewerRef.current = null; };
  }, [id]);

  const toggleSpin = () => { const next = !spin; setSpin(next); viewerRef.current?.setAutoRotate(next); };
  const toggleLid = () => { const toggle = viewerRef.current?.toggleLid; if (toggle) setLidOpen(toggle()); };

  return (
    <section className="mt-6 grid gap-2" aria-labelledby="vessels-3d">
      <h2 className={groupTitle} id="vessels-3d">Եկեղեցական սպասք՝ 3D</h2>
      <div ref={cardRef} className="vessel-stage paper-card relative h-[min(50svh,440px)] min-h-[300px] min-[560px]:h-[min(68svh,600px)] min-[560px]:min-h-[360px] overflow-hidden">
        {failed ? (
          <img className="absolute inset-0 m-auto max-h-[90%] max-w-[90%] object-contain" src={variant.thumb} alt={group.title} />
        ) : (
          <div ref={hostRef} className="absolute inset-0" />
        )}
        {loading ? (
          <div className="vessel-loading absolute inset-0 z-[1] grid place-content-center justify-items-center gap-3 text-[14px] font-semibold text-[#f3e6cc]" role="status" aria-live="polite">
            <span className="vessel-spinner" aria-hidden="true" />
            <span>{group.title}՝ բեռնվում է…</span>
          </div>
        ) : null}
        <Corner at="top-right">
          <FullscreenButton target={cardRef} />
        </Corner>
        {!failed ? (
          <div className="vessel-bottom absolute right-2 bottom-2 z-[2] flex flex-wrap items-center gap-1.5">
            {id === "burvar" || id === "aghavni" || id === "masnatup2" ? (
              <button type="button" className={canvasButton} aria-label={lidOpen ? "Փակել կափարիչը" : "Բացել կափարիչը"} title={lidOpen ? "Փակել կափարիչը" : "Բացել կափարիչը"} onClick={toggleLid}>
                <DoorOpen aria-hidden="true" size={16} />
              </button>
            ) : null}
            <button type="button" className={canvasButton} aria-label={spin ? "Կանգնեցնել պտույտը" : "Պտտել"} title={spin ? "Կանգնեցնել պտույտը" : "Պտտել"} onClick={toggleSpin}>
              {spin ? <Pause aria-hidden="true" size={16} /> : <Play aria-hidden="true" size={16} />}
            </button>
            <button type="button" className={canvasButton} aria-label="Սկզբնական տեսք" title="Սկզբնական տեսք" onClick={() => viewerRef.current?.reset()}>
              <RotateCcw aria-hidden="true" size={16} />
            </button>
          </div>
        ) : null}
        <p className="vessel-hint pointer-events-none absolute bottom-3 left-3 m-0 max-w-[55%] text-[11.5px] leading-snug text-[rgb(243_230_204/70%)]">Պտտեք մատով աջ ու ձախ, մեծացնել՝ լիէկրանում</p>
      </div>

      {/* Մի քանի մոդել ունեցող առարկայի տարբերակները (մասնատուփ, խաչվառ) */}
      {group.variants.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={`${group.title}՝ տարբերակներ`}>
          {group.variants.map((item) => (
            <button key={item.id} type="button" role="radio" aria-checked={item.id === id} onClick={() => show(item.id)}
              className={`pill-link cursor-pointer ${item.id === id ? "chip-on" : ""}`}>{item.label}</button>
          ))}
        </div>
      ) : null}

      <div className="vessel-thumbs flex gap-2 overflow-x-auto px-0.5 pt-1 pb-2" role="tablist" aria-label="Ընտրել առարկան">
        {groups.map((item) => (
          <button key={item.key} type="button" role="tab" aria-selected={item.key === groupKey} onClick={() => pick(item.key)}
            className={`paper-card grid w-[106px] shrink-0 cursor-pointer justify-items-center gap-1 rounded-button p-1.5 ${item.key === groupKey ? "chip-on -translate-y-0.5 outline-2 -outline-offset-2 outline-gold/75" : ""}`}>
            <img className="h-[72px] w-full object-contain" src={item.variants[0].thumb} alt="" loading="lazy" decoding="async" />
            <span className={`line-clamp-2 text-center text-[11.5px] leading-tight font-semibold ${item.key === groupKey ? "text-gold-bright" : "text-ink"}`}>{item.title}</span>
          </button>
        ))}
      </div>

      <div className="paper-panel rounded-card grid gap-1.5 px-4 py-3">
        <h3 className="m-0 font-noto text-[18px] font-semibold text-ink">{group.title}</h3>
        <span className={flag}>⚑ Ճշտել</span>
        <p className="reading-body m-0 text-[14.5px] leading-[1.65] text-ink">{group.text.replace(/\s*⚑\s*Ճշտել\.?/gu, "")}</p>
      </div>
    </section>
  );
}

// Ինչ է անում այս ֆայլը. «Եկեղեցական սպասք՝ 3D» ցուցափեղկը (/church/symbols)՝ 3D դիտիչ, առարկաների ցանկ, տարբերակներ, նկարագրություն։
