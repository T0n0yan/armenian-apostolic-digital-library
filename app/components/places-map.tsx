import { Minus, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ARMENIA_BORDER, ARMENIA_BOUNDS } from "../utils/armenia-border";
import { ArmeniaOutline } from "./armenia-outline";
import { currentTheme, mapStyle } from "../utils/map-style";
import { PlaceCard } from "./places-map/buttons";
import { useMapFraming } from "./places-map/framing";
import { applyPalette, DRAWING_ZOOM } from "./places-map/images";
import { addPlaceLayers } from "./places-map/layers";
import { useMapLoader } from "./places-map/loader";
import { savedView, saveView, type MapPlace, type NearView } from "./places-map/view";
// maplibre-gl 6-ի worker-ը առանձին ֆայլ է. Vite-ը այն պատճենում է assets-ում, և քարտեզին ասում ենք հասցեն։
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

export { FillPlaceButton, VisitButton } from "./places-map/buttons";
export type { MapPlace, NearView, PlacesShown } from "./places-map/view";

type MapLibre = typeof import("maplibre-gl");
type MapInstance = import("maplibre-gl").Map;

/**
 * Armenia alone, as its own shape on the page (no frame, nothing of the countries around): land,
 * water, roads and road names from OpenFreeMap's vector tiles in the site's light or dark colours,
 * with every published place on it. Nearby places gather into gold counts; tapping a church opens
 * its card. With `focus`, a small framed map of that one place (a place's own page).
 */
export function PlacesMap({ places, focus, visited = new Set<string>(), onToggleVisit, only, fitKey = "", near }: {
  places: MapPlace[]; focus?: string; visited?: Set<string>; onToggleVisit?: (id: string) => void;
  /** The places the filters leave (all when absent). */
  only?: Set<string>;
  /** Changes when the province filter does: the map then frames the places left. */
  fitKey?: string;
  /** The reader's position and radius: drawn as a dot in a ring, and the map frames the ring. */
  near?: NearView | null;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapInstance | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const [closing, setClosing] = useState(false);
  // Until the first tiles are drawn (slow connections), Armenia's outline shimmers in the map's place.
  const [ready, setReady] = useState(false);
  const { loaderGone, frame, loadMap } = useMapLoader(ready, focus);
  // The map is built once per list of places; the visited marks and the filter repaint it without rebuilding.
  const visitedRef = useRef(visited);
  visitedRef.current = visited;
  const onlyRef = useRef(only);
  onlyRef.current = only;
  const nearRef = useRef(near);
  nearRef.current = near;
  const features = (seen: Set<string>) => ({
    type: "FeatureCollection" as const,
    features: places.filter((place) => !onlyRef.current || onlyRef.current.has(place.id)).map((place) => ({
      type: "Feature" as const, geometry: { type: "Point" as const, coordinates: [place.longitude, place.latitude] },
      properties: {
        id: place.id, visited: seen.has(place.id), drawing: Boolean(place.icon), photo: Boolean(place.cover), pictured: Boolean(place.icon || place.cover),
        // Far away every place is a small disc (or its round photo); close up, its drawing.
        far: place.cover ? `photo-${place.id}` : seen.has(place.id) ? "cross-visited" : "cross-unvisited",
        near: place.icon ? `icon-${place.id}` : place.cover ? `photo-${place.id}` : seen.has(place.id) ? "cross-visited" : "cross-unvisited",
      },
    })),
  });
  useEffect(() => {
    const source = mapRef.current?.getSource("places") as import("maplibre-gl").GeoJSONSource | undefined;
    source?.setData(features(visited));
  }, [visited, only]); // eslint-disable-line react-hooks/exhaustive-deps

  useMapFraming({ mapRef, places, only, fitKey, near, ready });


  // The card closes with a short fade: by its ✕, a tap on the map, or a tap anywhere else on the page.
  const close = () => {
    if (!selectedRef.current) return;
    setClosing(true);
    window.setTimeout(() => { setSelected(null); setClosing(false); }, 160);
  };
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!selected) return;
    const outside = (event: PointerEvent) => { if (frame.current && !frame.current.contains(event.target as Node)) closeRef.current(); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [selected, frame]);

  // Back from a place's page: its card opens again where it was.
  useEffect(() => {
    if (!focus) setSelected(savedView()?.selected ?? null);
  }, [focus]);
  useEffect(() => {
    const map = mapRef.current;
    if (focus || !map) return;
    const center = map.getCenter();
    saveView({ lng: center.lng, lat: center.lat, zoom: map.getZoom(), selected });
  }, [selected, focus]);

  useEffect(() => {
    let map: MapInstance | null = null;
    if (!loadMap) return;
    let cancelled = false;
    let observer: MutationObserver | null = null;
    void (async () => {
      const module = await import("maplibre-gl");
      // maplibre-gl 6-ը միայն ESM է (namespace import). default-ը թողնված է հին build-ի համար։
      const maplibre = ((module as unknown as { default?: MapLibre }).default ?? module) as MapLibre;
      if (cancelled || !container.current) return;
      maplibre.setWorkerUrl(maplibreWorkerUrl);
      const ratio = Math.min(window.devicePixelRatio || 1, 3);
      const armenia = new maplibre.LngLatBounds([ARMENIA_BOUNDS[0][1], ARMENIA_BOUNDS[0][0]], [ARMENIA_BOUNDS[1][1], ARMENIA_BOUNDS[1][0]]);
      const focused = focus ? places.find((place) => place.id === focus) : undefined;
      const left = focus ? null : savedView();
      map = new maplibre.Map({
        container: container.current,
        style: mapStyle(currentTheme()),
        attributionControl: false,
        dragRotate: false, pitchWithRotate: false, touchPitch: false, maxZoom: 18,
        ...(focused ? { center: [focused.longitude, focused.latitude] as [number, number], zoom: DRAWING_ZOOM + 0.5 }
          : left ? { center: [left.lng, left.lat] as [number, number], zoom: left.zoom }
          : { bounds: armenia, fitBoundsOptions: { padding: 14 } }),
      });
      map.touchZoomRotate.disableRotation();
      mapRef.current = map;
      const m = map;

      // Armenia's border shapes the map with a clip-path on the canvas only. Before, a CSS mask with
      // a new SVG picture was set on every move: iPhone decodes such a picture asynchronously and
      // drew nothing meanwhile, so the whole map flickered away while dragging or zooming.
      // Քարտեզի եզրը՝ clip-path canvas-ի վրա. ամեն շարժման ժամանակ նոր նկար (mask) iPhone-ում քարտեզը թարթեցնում էր։
      // clip-path-ը կտրում է նաև սեղմումները, իսկ MapLibre-ն լսում է միայն canvas-container-ի ներսի
      // հպումները. ուրվագծից դուրս քաշելը քարտեզը չէր շարժում։ Canvas-ի տակ թափանցիկ շերտը նույն
      // container-ի մեջ է, ուստի ուրվագծից դուրս հպումը հասնում է նրան, և քարտեզը շարժվում է։
      if (!focus) {
        const catcher = document.createElement("div");
        catcher.className = "places-map-catcher";
        catcher.setAttribute("aria-hidden", "true");
        const holder = m.getCanvasContainer();
        holder.insertBefore(catcher, holder.firstChild);
      }
      const clip = () => {
        if (focus) return;
        const d = ARMENIA_BORDER.map((ring) => `M${ring.map(([lat, lng]) => { const p = m.project([lng, lat]); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join("L")}Z`).join("");
        m.getCanvas().style.clipPath = `path("${d}")`;
      };

      m.once("idle", () => { if (!cancelled) setReady(true); });
      m.on("load", () => addPlaceLayers({ m, focus, armenia, ratio, places, nearRef, visitedRef, features, setSelected, closeRef, clip }));
      m.on("move", clip);
      if (!focus) m.on("moveend", () => { const center = m.getCenter(); saveView({ lng: center.lng, lat: center.lat, zoom: m.getZoom(), selected: selectedRef.current }); });
      m.on("resize", clip);
      // The site's theme can change while the map is open (settings, sunset).
      observer = new MutationObserver(() => applyPalette(m, currentTheme()));
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    })().catch((error: unknown) => {
      // Քարտեզը պահանջում է WebGL 2 (maplibre-gl 6). հին սարքում էջի մնացածը (ցանկը) աշխատում է։
      console.error("places map", error);
      if (!cancelled && container.current) {
        container.current.textContent = "Քարտեզը այս սարքում չի բացվում։ Եկեղեցիների ցանկը՝ ներքևում։";
        container.current.setAttribute("style", "display:grid;place-items:center;padding:24px;text-align:center;font-size:0.875rem;color:var(--muted, #6b5a52)");
      }
    });
    return () => { cancelled = true; observer?.disconnect(); map?.remove(); mapRef.current = null; };
  }, [places, focus, loadMap]);

  const current = places.find((place) => place.id === selected);
  const zoom = (by: number) => mapRef.current?.easeTo({ zoom: mapRef.current.getZoom() + by });
  return (
    <div ref={frame} className={focus ? "places-map-small" : "places-map-free"}>
      <div ref={container} className={`places-map ${ready ? "" : "is-loading"}`} role="region" aria-label="Սրբավայրերի քարտեզ" />
      {loaderGone ? null : (
        <div className={`places-map-loading ${ready ? "is-ready" : ""}`} role="status" aria-label={ready ? undefined : "Քարտեզը բեռնվում է…"}>
          {focus ? <span className="page-bone block h-full w-full" /> : <ArmeniaOutline />}
        </div>
      )}
      <div className="places-map-zoom">
        <button type="button" onClick={() => zoom(1)} aria-label="Մոտեցնել"><Plus aria-hidden="true" size={17} /></button>
        <button type="button" onClick={() => zoom(-1)} aria-label="Հեռացնել"><Minus aria-hidden="true" size={17} /></button>
      </div>
      {current ? <PlaceCard key={current.id} place={current} onClose={close} closing={closing} visited={visited.has(current.id)} onToggleVisit={() => onToggleVisit?.(current.id)} /> : null}

    </div>
  );
}

// Ինչ է անում այս ֆայլը. սրբավայրերի քարտեզը, «Եղել եմ» և «Լրացնել» կոճակները, ֆիլտրերը։
// Կանչում են app/routes/places.tsx և place.tsx էջերը։
