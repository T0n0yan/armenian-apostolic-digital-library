// Եկեղեցու ներսը «Եկեղեցու կառուցվածքը» էջում. քայլում ես ներսում կամ նայում վերևից, սեղմած մասին տեսախցիկը մոտենում է։
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { computeHotspots, defaultView, type Hotspot, type V3 } from "./model";
import { detour } from "./room/detour";
import { OWN_ROOMS } from "./room/narekatsi";
import type { ChurchScene } from "./scene";
import { StageNotice, type StageState } from "./stage-notice";
import { TEMPLATES } from "./templates";
import { VesselCard } from "./vessel-card";
import { loadVesselInfo, type VesselInfo } from "./vessel-info";
import { furnish, vesselSpots } from "./vessel-places";

export type InsideLook = "walk" | "cutaway";
/** Ինչ կարող է անել պատուհանի կոճակների շարքը երկու տեսքի հետ էլ (դրսից՝ types-stage.tsx)։ */
export type StageHandle = { reset: () => void };

/** Ուղեցույցի մասը → կետը ներսի մոդելի վրա։ */
export const INSIDE_SPOT: Record<string, string> = { altar: "khoran", bema: "bem", curtain: "varaguyr", dask: "das", atyan: "atyan", nave: "nav", sacristy: "avandatun", font: "avazan", dome: "gmbet", narthex: "gavit" };
/** Վերևից նայելիս որքան ցածր նայել կետից (մետր), որ մասն ինքը լինի մեջտեղում։ */
const LOWER: Record<string, number> = { altar: 1.8, dome: 2.2 };
/** Վերևից նայելիս որքան մոտենալ (մետր)։ */
const NEAR: Record<string, number> = { altar: 19, dome: 24, nave: 17, narthex: 23, sacristy: 18, curtain: 15, font: 6.5 };

/** Ներսից որտեղից ենք նայում մասին. `far`՝ քանի մետր դեպի արևմուտք, `up`՝ աչքի բարձրությունը հատակից։ Չունեցողը՝ իր կետի տեսախցիկով։ */
const STAND: Record<string, { far: number; up: number }> = { altar: { far: 8.2, up: 2.5 }, bema: { far: 5.6, up: 2.6 }, curtain: { far: 6.5, up: 2.2 }, atyan: { far: 4.4, up: 2.2 }, sacristy: { far: 1.7, up: 1.7 }, narthex: { far: 2.3, up: 1.7 } };

/** Ներսի սկզբնական տեսքը (և «Նավ»-ը)՝ նավի մեջտեղից դեպի Ավագ խորան. մուտքի մոտից կողքի պատերն են փակում տեսարանը։ */
const ENTER: [V3, V3] = [[0, 2.3, 5.2], [0, 3.1, -6]];
/** Իր ներսն ունեցող եկեղեցիների սկզբնական տեսքը (դահլիճներն ավելի երկար են)։ */
const ENTER_OWN: Record<string, [V3, V3]> = { etchmiadzin: [[0, 2.3, 6.5], [0, 3.1, -6]], narekatsi: OWN_ROOMS.narekatsi.enter };

/** Ամբողջ եկեղեցին վերևից։ Հեռախոսում նայում ենք մի քիչ վերև և հեռվից, որ գմբեթը անվան տակ չմնա։ */
function wholeFor(model: Parameters<typeof defaultView>[0], host: HTMLElement | null) {
  const above = OWN_ROOMS[model.id]?.above, { eye, look } = above ? { eye: above[0], look: above[1] } : defaultView(model, "cutaway");
  if (!host || host.clientWidth >= 560) return { eye, look };
  const up = (point: V3, more: number): V3 => [look[0] + (point[0] - look[0]) * more, look[1] + 3.4 + (point[1] - look[1]) * more, look[2] + (point[2] - look[2]) * more];
  return { eye: up(eye, 1.32), look: up(look, 1) };
}

/** Որտեղ կանգնել և ուր նայել ներսում։ */
function standAt(spot: Hotspot): { eye: V3; look: V3 } {
  const stand = STAND[spot.id];
  if (!stand) return spot;
  const [x, y, z] = spot.id === "altar" ? spot.look : spot.at;
  return { eye: [spot.id === "curtain" ? x * 0.55 : x, stand.up, z + stand.far], look: [x, spot.id === "sacristy" || spot.id === "narthex" ? 1.6 : spot.id === "altar" ? y - 1.4 : y, z] };
}

/** Սահուն տեղափոխում ներսում (scene.fly-ը միայն վերևի և դրսի տեսքի համար է)։ Վերադարձնում է կանգնեցնողը։ */
function stroll(view: ChurchScene, to: { eye: V3; look: V3 }) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { view.focus(to.eye, to.look); return () => undefined; }
  const from = view.getView(), begin = performance.now();
  // Նայելու կետը մոտ է աչքին. տանում ենք նույն հեռավորության վրա, որ հայացքը հավասար պտտվի
  const reach = Math.hypot(...to.eye.map((value, i) => to.look[i] - value));
  const start = from.look.map((value, i) => from.eye[i] + (value - from.eye[i]) * reach);
  let frame = 0;
  const step = () => {
    const t = Math.min(1, Math.max(0, (performance.now() - begin) / 1100)), ease = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
    const mix = (a: readonly number[], b: readonly number[]) => a.map((value, i) => value + (b[i] - value) * ease) as unknown as V3;
    view.focus(mix(from.eye, to.eye), mix(start, to.look));
    frame = t < 1 ? requestAnimationFrame(step) : 0;
  };
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

/** Պատրաստի ներսը (GLB)՝ միայն այն եկեղեցու համար, որն այն ունի։ */
const loadOwn = async (id: string, redraw: () => void, onShare: (share: number) => void) => (await import("./room/shell")).loadRoom(id, OWN_ROOMS[id].pictures, redraw, onShare);

type Props = { template: string; parts: { id: string; name: string }[]; part: string | null; look: InsideLook; shown: boolean; free: boolean; handle: RefObject<StageHandle | null>; onPick: (id: string) => void };

export function InsideStage({ template, parts, part, look, shown, free, handle, onPick }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ChurchScene | null>(null);
  const [ready, setReady] = useState<StageState>("wait");
  /** Որքանն է պատրաստ (0–100). կոդը եկավ՝ 60, հետո մոդելը կառուցվում է տեղում։ */
  const [percent, setPercent] = useState(0);
  const [attempt, setAttempt] = useState(0);
  /** «Ամբողջը» կոճակի սեղմումները. ամեն մեկը նորից բերում է սկզբնական տեսքը։ */
  const [again, setAgain] = useState(0);
  const own = OWN_ROOMS[template];
  const model = own?.model ?? TEMPLATES.find((item) => item.id === template) ?? TEMPLATES[0];
  const key = parts.map(({ id, name }) => `${id}:${name}`).join("|");
  const spots = useMemo(() => {
    const all = computeHotspots(model);
    return key.split("|").flatMap((line): Hotspot[] => {
      const [id, name] = line.split(":");
      const spot = all.find((item) => item.id === INSIDE_SPOT[id]);
      return spot ? [{ ...spot, at: own?.points[id] ?? spot.at, id, name, near: undefined, item: undefined }] : [];
    });
  }, [model, own, key]);
  const pick = useRef(onPick);
  useEffect(() => { pick.current = onPick; }, [onPick]);
  /** Սեղմած սպասքը (կետի id-ն) և բոլորի բացատրությունները։ Մասը կամ տեսքը փոխելիս պատուհանը փակվում է։ */
  const [vessel, setVessel] = useState<string | null>(null);
  const [info, setInfo] = useState(new Map<string, VesselInfo>());
  const opened = vessel ? info.get(vessel.split(":")[1]) : undefined;
  const close = useCallback(() => setVessel(null), []);
  const place = `${part}|${look}|${shown}|${again}`, [was, setWas] = useState(place);
  if (was !== place) { setWas(place); setVessel(null); }

  useEffect(() => {
    let live = true;
    void Promise.all([import("./scene"), import("./vessels"), loadVesselInfo(), own && loadOwn(template, () => scene.current?.redraw(), (share) => { if (live) setPercent(10 + share * 80); })]).then(async ([{ createChurchScene, webglAvailable }, { placeVessels }, words, shell]) => {
      if (!live) return;
      setPercent(shell ? 95 : 60);
      await new Promise((done) => setTimeout(done, 60)); // գիծը հասցնի երևալ, մինչև կառուցելը զբաղեցնի էջը
      if (!live || !host.current) return;
      if (!webglAvailable()) { setReady("none"); return; }
      setInfo(words);
      const { model: room, places } = furnish(model);
      const choose = (id: string) => { if (!id.startsWith("vessel:")) pick.current(id); else if (words.has(id.split(":")[1])) setVessel(id); };
      scene.current = createChurchScene(host.current, {
        model: shell ? model : room, shell, detour: own && ((from, to) => detour(from, to, own.blocks, own.stops)), spots: [...spots, ...vesselSpots(model, places, (id) => words.get(id)?.word)], calm: true, onPick: choose, onStuck: () => setReady("failed"),
        furnish: shell ? undefined : (tools) => placeVessels(tools, places, choose), // պատրաստի ներսում աշտանակներն արդեն տեղում են
      });
      handle.current = { reset: () => setAgain((n) => n + 1) };
      setReady("on");
    }).catch(() => { if (live) setReady("failed"); });
    return () => { live = false; scene.current?.dispose(); scene.current = null; };
  }, [model, own, template, spots, handle, attempt]);

  useEffect(() => { if (ready === "on") scene.current?.setFree(free); }, [ready, free]);

  useEffect(() => { if (ready === "on") scene.current?.select(vessel ?? part); }, [ready, vessel, part]);

  // Ընտրված մասին մոտենում ենք. ներսից՝ դիմացը, վերևից՝ օդից։ Մաս չկա՝ ամբողջ եկեղեցին
  useEffect(() => {
    if (ready !== "on" || !shown) return;
    let stop = () => undefined as void;
    const timer = window.setTimeout(() => {
      const view = scene.current, spot = spots.find((item) => item.id === part);
      if (!view) return;
      view.select(spot ? spot.id : null);
      if (look === "walk") {
        view.setMode("walk");
        if (!spot || spot.id === "nave") view.focus(...(ENTER_OWN[model.id] ?? ENTER)); else stop = stroll(view, standAt(spot));
        return;
      }
      const whole = wholeFor(model, host.current);
      if (!spot) { view.fly("cutaway", whole.eye, whole.look); return; }
      const [x, y, z] = [spot.at[0], spot.at[1] - (LOWER[spot.id] ?? 0), spot.at[2]];
      const from = spot.id === "font" ? spot.eye : whole.eye; // պատի հետևում է. մոտենում ենք դիմացից
      const [dx, dy, dz] = [from[0] - x, from[1] - y, from[2] - z];
      const near = (NEAR[spot.id] ?? 13) / Math.hypot(dx, dy, dz);
      view.fly("cutaway", [x + dx * near, y + dy * near, z + dz * near], [x, y, z]);
    }, 80);
    const node = host.current;
    const hold = () => stop();
    node?.addEventListener("pointerdown", hold, { capture: true });
    return () => { window.clearTimeout(timer); stop(); node?.removeEventListener("pointerdown", hold, { capture: true }); };
  }, [ready, shown, look, part, spots, model, again]);

  return <>
    <div className="guide-stage-host" ref={host} data-ready={ready} role="img" aria-label="Եկեղեցու ներսը՝ 3D մոդել" />
    {opened ? <VesselCard info={opened} onClose={close} /> : null}
    <StageNotice state={ready} percent={percent} onRetry={() => { setReady("wait"); setPercent(0); setAttempt((n) => n + 1); }} />
  </>;
}

// Ինչ է անում այս ֆայլը. եկեղեցու ներսի 3D-ն՝ ընտրված մասով. կանչում է guide-stage.tsx-ը։
