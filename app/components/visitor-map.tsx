import { Globe2, MapPin } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ARMENIA_BOUNDS } from "../utils/armenia-border";
import { MAP_PALETTES, currentTheme, mapStyle } from "../utils/map-style";
import { AM_REGIONS, cityName, countryName, type LocationStats } from "../utils/visitor-geo";
// maplibre-gl 6-ի worker-ը առանձին ֆայլ է (տես places-map.tsx)։
import maplibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

type MapLibre = typeof import("maplibre-gl");
type MapInstance = import("maplibre-gl").Map;
type View = "armenia" | "world";
type Picked = { title: string; count: number } | null;

const GOLD = "#c39448";
const LIST_SIZE = 15;

/** Շրջանի չափը՝ ըստ այցելուների (մակերեսը համեմատական է թվին)։ */
function radius(count: number, max: number, smallest: number, largest: number) {
  return smallest + (largest - smallest) * Math.sqrt(count / Math.max(1, max));
}

/** Թվերի ցանկ՝ նույն ոսկեգույն գծերով, ինչ «Սարքեր»-ում։ */
function BarList({ rows, empty }: { rows: Array<{ key: string; label: string; count: number }>; empty: string }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (total === 0) return <p className="m-0 text-[12.5px] text-faint">{empty}</p>;
  return (
    <ul className="m-0 grid list-none gap-1.5 p-0">
      {rows.map((row) => (
        <li key={row.key} className="grid grid-cols-[minmax(0,150px)_1fr_auto] items-center gap-2.5 text-[12.5px]">
          <span className="truncate text-ink">{row.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-subtle"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#b07d2e,#e2c27e)]" style={{ width: `${Math.max(3, (row.count / total) * 100)}%` }} /></span>
          <span className="tabular-nums text-muted">{row.count} · {Math.round((row.count / total) * 100)}%</span>
        </li>
      ))}
    </ul>
  );
}

/** Առաջին LIST_SIZE տողերը, մնացածը՝ մեկ «Այլ» տողում։ */
function topRows(rows: Array<{ key: string; label: string; count: number }>) {
  if (rows.length <= LIST_SIZE) return rows;
  const rest = rows.slice(LIST_SIZE).reduce((sum, row) => sum + row.count, 0);
  return [...rows.slice(0, LIST_SIZE), { key: "__other", label: "Այլ", count: rest }];
}

/**
 * Ադմինի քարտեզը. որտեղից են մտնում (մոտավոր, Cloudflare-ի IP-ով որոշած քաղաքը)։ «Հայաստան»՝ մարզերը
 * ներկված ըստ այցելուների և քաղաքների շրջաններ, «Աշխարհ»՝ քաղաքների շրջաններ։ Տակը՝ նույն թվերը ցանկով։
 */
export function VisitorMap({ stats }: { stats: LocationStats }) {
  const [view, setView] = useState<View>("armenia");
  const [picked, setPicked] = useState<Picked>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapInstance | null>(null);
  const boundsRef = useRef<import("maplibre-gl").LngLatBounds | null>(null);

  const regionCount = useMemo(() => new Map(stats.regions.map((row) => [row.code, row.count])), [stats.regions]);
  const armeniaTotal = stats.countries.find((row) => row.country === "AM")?.count ?? 0;

  useEffect(() => {
    let cancelled = false;
    let map: MapInstance | null = null;
    void (async () => {
      try {
        const [module, { ARMENIA_REGIONS }] = await Promise.all([import("maplibre-gl"), import("../utils/armenia-regions")]);
        const maplibre = ((module as unknown as { default?: MapLibre }).default ?? module) as MapLibre;
        if (cancelled || !container.current) return;
        maplibre.setWorkerUrl(maplibreWorkerUrl);
        const theme = currentTheme();
        const colors = MAP_PALETTES[theme];
        const armenia = new maplibre.LngLatBounds([ARMENIA_BOUNDS[0][1], ARMENIA_BOUNDS[0][0]], [ARMENIA_BOUNDS[1][1], ARMENIA_BOUNDS[1][0]]);
        boundsRef.current = armenia;
        map = new maplibre.Map({
          container: container.current, style: mapStyle(theme), attributionControl: false,
          dragRotate: false, pitchWithRotate: false, touchPitch: false, maxZoom: 11, renderWorldCopies: false,
          bounds: armenia, fitBoundsOptions: { padding: 12 },
        });
        map.touchZoomRotate.disableRotation();
        // Մկնիկի անիվը ոլորում է էջը, ոչ թե քարտեզը. մեծացնելու համար՝ +/− կոճակները կամ երկու մատով։
        map.scrollZoom.disable();
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
        // Աղբյուրի նշանը գալիս է OpenFreeMap-ից. մերը չենք ավելացնում, որ չկրկնվի։
        map.addControl(new maplibre.AttributionControl({ compact: true }));
        mapRef.current = map;
        const m = map;

        const maxRegion = Math.max(1, ...stats.regions.map((row) => row.count));
        const regions = {
          type: "FeatureCollection" as const,
          features: Object.entries(ARMENIA_REGIONS).map(([code, rings]) => ({
            type: "Feature" as const,
            properties: { code, name: AM_REGIONS[code] ?? code, count: regionCount.get(code) ?? 0, share: (regionCount.get(code) ?? 0) / maxRegion },
            geometry: { type: "MultiPolygon" as const, coordinates: rings.map((ring) => [ring.map(([lat, lng]) => [lng, lat])]) },
          })),
        };
        const maxCity = Math.max(1, ...stats.cities.map((row) => row.count));
        const cities = {
          type: "FeatureCollection" as const,
          features: stats.cities.map((row) => ({
            type: "Feature" as const,
            properties: { name: `${cityName(row.city, row.country)}, ${countryName(row.country)}`, count: row.count, armenia: row.country === "AM" ? 1 : 0, share: row.count / maxCity },
            geometry: { type: "Point" as const, coordinates: [row.longitude, row.latitude] },
          })),
        };

        m.on("load", () => {
          // Երկրների սահմաններն ու անունները (աշխարհի քարտեզի համար), հայերեն, եթե կա։
          m.addLayer({ id: "countries", type: "line", source: "osm", "source-layer": "boundary", filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]], paint: { "line-color": colors.casing, "line-width": 1 } });
          m.addLayer({
            id: "place-names", type: "symbol", source: "osm", "source-layer": "place",
            filter: ["in", ["get", "class"], ["literal", ["country", "city"]]], maxzoom: 9,
            layout: { "text-field": ["coalesce", ["get", "name:hy"], ["get", "name"]], "text-font": ["Noto Sans Regular"], "text-size": 11 },
            paint: { "text-color": colors.label, "text-halo-color": colors.halo, "text-halo-width": 1.2, "text-opacity": 0.75 },
          });
          m.addSource("regions", { type: "geojson", data: regions });
          m.addLayer({ id: "region-fill", type: "fill", source: "regions", paint: { "fill-color": GOLD, "fill-opacity": ["case", [">", ["get", "count"], 0], ["+", 0.12, ["*", 0.55, ["get", "share"]]], 0.04] } });
          m.addLayer({ id: "region-line", type: "line", source: "regions", paint: { "line-color": colors.border, "line-width": 1.2, "line-opacity": 0.8 } });
          m.addSource("cities", { type: "geojson", data: cities });
          m.addLayer({
            id: "city-dots", type: "circle", source: "cities",
            paint: {
              "circle-color": "#b07d2e", "circle-opacity": 0.78, "circle-stroke-color": "#fbf4e4", "circle-stroke-width": 1.5,
              "circle-radius": ["interpolate", ["linear"], ["sqrt", ["get", "share"]], 0, 4, 1, 20],
            },
          });
          m.addLayer({
            id: "city-count", type: "symbol", source: "cities", filter: [">", ["get", "count"], 1],
            layout: { "text-field": ["to-string", ["get", "count"]], "text-font": ["Noto Sans Bold"], "text-size": 10, "text-allow-overlap": true },
            paint: { "text-color": "#fffaf0" },
          });
          const pick = (event: import("maplibre-gl").MapLayerMouseEvent) => {
            const properties = event.features?.[0]?.properties as { name?: string; count?: number } | undefined;
            if (properties?.name) setPicked({ title: properties.name, count: Number(properties.count ?? 0) });
          };
          m.on("click", "city-dots", pick);
          m.on("click", "region-fill", (event) => {
            if (m.queryRenderedFeatures(event.point, { layers: ["city-dots"] }).length) return;
            pick(event);
          });
          for (const layer of ["city-dots", "region-fill"]) {
            m.on("mouseenter", layer, () => { m.getCanvas().style.cursor = "pointer"; });
            m.on("mouseleave", layer, () => { m.getCanvas().style.cursor = ""; });
          }
        });
        m.once("idle", () => { if (!cancelled) setReady(true); });
        m.on("error", () => null);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => { cancelled = true; map?.remove(); mapRef.current = null; };
  }, [stats, regionCount]);

  // Ներդիր փոխելիս՝ միայն տեսադաշտը։
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    setPicked(null);
    if (view === "armenia" && boundsRef.current) map.fitBounds(boundsRef.current, { padding: 12, duration: 600 });
    else map.flyTo({ center: [30, 35], zoom: Math.max(0.4, Math.log2((container.current?.clientWidth ?? 360) / 512) + 0.2), duration: 600 });
  }, [view]);

  const tabClass = (active: boolean) => `inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-control border-0 bg-transparent text-[13px] font-bold ${active ? "chip-on text-gold-bright" : "text-muted"}`;
  const regionRows = Object.keys(AM_REGIONS)
    .map((code) => {
      // Քանիսն են տեղորոշումից (ճշգրիտ), մնացածը՝ IP-ով։
      const precise = stats.regions.find((row) => row.code === code)?.precise ?? 0;
      return { key: code, label: precise ? `${AM_REGIONS[code]} (${precise}-ը՝ ճշգրիտ)` : AM_REGIONS[code], count: regionCount.get(code) ?? 0 };
    })
    .filter((row) => row.count > 0).sort((a, b) => b.count - a.count);
  const armeniaCities = topRows(stats.cities.filter((row) => row.country === "AM").map((row) => ({ key: row.city, label: cityName(row.city, "AM"), count: row.count })));
  const worldCities = topRows(stats.cities.filter((row) => row.country !== "AM").map((row) => ({ key: `${row.country}:${row.city}`, label: `${row.city}, ${countryName(row.country)}`, count: row.count })));
  const countries = topRows(stats.countries.map((row) => ({ key: row.country, label: countryName(row.country), count: row.count })));

  return (
    <div className="grid gap-3">
      <h3 className="m-0 flex items-center gap-2 text-[14px]"><MapPin aria-hidden="true" size={16} className="text-gold" /> Որտեղից են մտնում</h3>
      <div className="grid grid-cols-2 gap-1.5 rounded-button bg-subtle p-1" role="tablist" aria-label="Քարտեզ">
        <button type="button" role="tab" aria-selected={view === "armenia"} className={tabClass(view === "armenia")} onClick={() => setView("armenia")}><MapPin aria-hidden="true" size={16} /> Հայաստան · {armeniaTotal}</button>
        <button type="button" role="tab" aria-selected={view === "world"} className={tabClass(view === "world")} onClick={() => setView("world")}><Globe2 aria-hidden="true" size={16} /> Աշխարհ · {stats.located}</button>
      </div>
      <div className="relative h-[340px] overflow-hidden rounded-card border border-edge bg-subtle min-[620px]:h-[420px]">
        {/* absolute չդնել. maplibre-gl.css-ի `.maplibregl-map{position:relative}`-ը production-ում հաղթում էր, և բարձրությունը 0 էր դառնում։ */}
        <div ref={container} className="h-full w-full" />
        {!ready && !failed ? <p className="absolute inset-0 m-0 grid place-items-center text-[12.5px] text-faint">Քարտեզը բեռնվում է…</p> : null}
        {failed ? <p className="absolute inset-0 m-0 grid place-items-center text-[12.5px] text-faint">Քարտեզը չբացվեց. թվերը ներքևում են։</p> : null}
      </div>
      <p className="m-0 min-h-5 text-[12.5px] text-muted" aria-live="polite">
        {picked ? <><b className="text-ink">{picked.title}</b> · {picked.count} այցելու</> : "Սեղմեք մարզին կամ շրջանին՝ թիվը տեսնելու համար։"}
      </p>
      <p className="m-0 text-[12px] leading-[18px] text-faint">
        Տեղը մոտավոր է (ըստ ինտերնետի, քաղաքի ճշտությամբ)։ Բջջային ինտերնետով մտնողները հաճախ երևում են Երևանում, VPN-ով մտնողները՝ այլ երկրում։ Հաշվվում են սարքերը, որոնք մտել են այս հնարավորությունից հետո։
      </p>

      {view === "armenia" ? (
        <div className="grid gap-4 min-[620px]:grid-cols-2">
          <div className="grid gap-2"><h4 className="m-0 text-[13px] text-muted">Մարզեր</h4><BarList rows={regionRows} empty="Դեռ տվյալ չկա։" /></div>
          <div className="grid gap-2"><h4 className="m-0 text-[13px] text-muted">Քաղաքներ</h4><BarList rows={armeniaCities} empty="Դեռ տվյալ չկա։" /></div>
        </div>
      ) : (
        <div className="grid gap-4 min-[620px]:grid-cols-2">
          <div className="grid gap-2"><h4 className="m-0 text-[13px] text-muted">Երկրներ</h4><BarList rows={countries} empty="Դեռ տվյալ չկա։" /></div>
          <div className="grid gap-2"><h4 className="m-0 text-[13px] text-muted">Քաղաքներ (Հայաստանից դուրս)</h4><BarList rows={worldCities} empty="Դեռ տվյալ չկա։" /></div>
        </div>
      )}
    </div>
  );
}

// Ինչ է անում այս ֆայլը. ադմինի այցելուների քարտեզը (որ երկրներից և քաղաքներից են բացել կայքը, անանուն)։
// Կանչում է app/routes/admin.tsx-ը։
