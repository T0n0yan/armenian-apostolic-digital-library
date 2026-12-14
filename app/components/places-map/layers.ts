import type { GeoJSONSourceSpecification, LngLatBounds, Map as MapInstance } from "maplibre-gl";

import { ARMENIA_BORDER } from "../../utils/armenia-border";
import { MAP_PALETTES, currentTheme } from "../../utils/map-style";
import { placeThumbUrl } from "../../utils/places";
import { crossImage, drawingImage, DRAWING_ZOOM, photoImage, VISIT_COLORS } from "./images";
import { nearData, type MapPlace, type NearView } from "./view";

type Ref<T> = { current: T };

/** Քարտեզի «load»-ի ժամանակ. սահմանը, «մոտակայքի» օղակը, սրբավայրերի շերտերը, նկարները և սեղմումները։ Մարմինը՝ բառացի PlacesMap-ից։ */
export function addPlaceLayers({ m, focus, armenia, ratio, places, nearRef, visitedRef, features, setSelected, closeRef, clip }: {
  m: MapInstance; focus: string | undefined; armenia: LngLatBounds; ratio: number; places: MapPlace[];
  nearRef: Ref<NearView | null | undefined>; visitedRef: Ref<Set<string>>;
  features: (seen: Set<string>) => GeoJSONSourceSpecification["data"]; setSelected: (id: string) => void; closeRef: Ref<() => void>; clip: () => void;
}) {
  if (!focus) {
    // No farther out than all of Armenia, also when the map opened where the reader left it.
    m.setMinZoom((m.cameraForBounds(armenia, { padding: 14 })?.zoom ?? m.getZoom()) - 0.1);
    m.setMaxBounds([[armenia.getWest() - 0.6, armenia.getSouth() - 0.4], [armenia.getEast() + 0.6, armenia.getNorth() + 0.4]]);
  }
  m.addSource("armenia", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: ARMENIA_BORDER.map((ring) => ring.map(([lat, lng]) => [lng, lat])) } } });
  m.addLayer({ id: "armenia-border", type: "line", source: "armenia", paint: { "line-color": MAP_PALETTES[currentTheme()].border, "line-width": 3, "line-opacity": 0.9 } });

  // «Իմ մոտակայքում»: the ring around the reader and their dot, under the places.
  m.addSource("near", { type: "geojson", data: nearData(nearRef.current) });
  m.addLayer({ id: "near-area", type: "fill", source: "near", filter: ["==", ["get", "part"], "area"], paint: { "fill-color": "#d9b56f", "fill-opacity": 0.13 } });
  m.addLayer({ id: "near-edge", type: "line", source: "near", filter: ["==", ["get", "part"], "area"], paint: { "line-color": "#b07d2e", "line-width": 1.6, "line-dasharray": [3, 2], "line-opacity": 0.85 } });
  m.addLayer({ id: "near-halo", type: "circle", source: "near", filter: ["==", ["get", "part"], "me"], paint: { "circle-radius": 17, "circle-color": "#2f7fd8", "circle-opacity": 0.18 } });
  m.addLayer({ id: "near-me", type: "circle", source: "near", filter: ["==", ["get", "part"], "me"], paint: { "circle-radius": 7, "circle-color": "#2f7fd8", "circle-stroke-color": "#ffffff", "circle-stroke-width": 2.5 } });

  m.addImage("cross-visited", crossImage(ratio, VISIT_COLORS.visited), { pixelRatio: ratio });
  m.addImage("cross-unvisited", crossImage(ratio, VISIT_COLORS.unvisited), { pixelRatio: ratio });
  m.addSource("places", { type: "geojson", cluster: !focus, clusterRadius: 40, clusterMaxZoom: 12, data: features(visitedRef.current) });
  m.addLayer({
    id: "clusters", type: "circle", source: "places", filter: ["has", "point_count"],
    paint: {
      "circle-color": "#c39448", "circle-stroke-color": "#fbf4e4", "circle-stroke-width": 3,
      "circle-radius": ["step", ["get", "point_count"], 14, 10, 17, 50, 21], "circle-opacity": 0.95,
    },
  });
  m.addLayer({
    id: "cluster-count", type: "symbol", source: "places", filter: ["has", "point_count"],
    layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-allow-overlap": true },
    paint: { "text-color": "#2a1708" },
  });
  m.addLayer({
    id: "places", type: "symbol", source: "places", filter: ["!", ["has", "point_count"]],
    layout: {
      "icon-image": ["step", ["zoom"], ["get", "far"], DRAWING_ZOOM, ["get", "near"]], "icon-allow-overlap": true,
      "icon-anchor": ["step", ["zoom"], "center", DRAWING_ZOOM, ["case", ["get", "drawing"], "bottom", "center"]],
    },
  });

  // A drawing or photo marker carries its visited colour as a small dot at its foot.
  m.addLayer({
    id: "place-status", type: "circle", source: "places", filter: ["all", ["!", ["has", "point_count"]], ["get", "pictured"]],
    paint: {
      "circle-radius": 5, "circle-color": ["case", ["get", "visited"], VISIT_COLORS.visited, VISIT_COLORS.unvisited], "circle-stroke-color": "#fbf4e4", "circle-stroke-width": 1.5,
      // A far-away drawing place is already a coloured disc: its dot shows only with the drawing.
      "circle-opacity": ["step", ["zoom"], ["case", ["get", "photo"], 1, 0], DRAWING_ZOOM, 1],
      "circle-stroke-opacity": ["step", ["zoom"], ["case", ["get", "photo"], 1, 0], DRAWING_ZOOM, 1],
    },
  });

  // Drawings and cover photos arrive one by one; each shows as soon as it is loaded.
  for (const place of places) {
    if (place.icon) {
      void drawingImage(placeThumbUrl(place.icon, 320), ratio).then((data) => { if (!m.hasImage(`icon-${place.id}`)) m.addImage(`icon-${place.id}`, data, { pixelRatio: ratio }); }).catch(() => undefined);
    }
    if (place.cover) {
      void photoImage(placeThumbUrl(place.cover), ratio).then((data) => { if (!m.hasImage(`photo-${place.id}`)) m.addImage(`photo-${place.id}`, data, { pixelRatio: ratio }); }).catch(() => undefined);
    }
  }

  if (!focus) {
    m.on("click", "clusters", async (event) => {
      const feature = event.features?.[0];
      const source = m.getSource("places") as import("maplibre-gl").GeoJSONSource;
      if (!feature) return;
      const zoom = await source.getClusterExpansionZoom(feature.properties.cluster_id as number);
      m.easeTo({ center: (feature.geometry as { coordinates: [number, number] }).coordinates, zoom: zoom + 0.3 });
    });
    m.on("click", "places", (event) => { const id = event.features?.[0]?.properties.id; if (typeof id === "string") setSelected(id); });
    m.on("click", (event) => { if (!m.queryRenderedFeatures(event.point, { layers: ["places", "clusters"] }).length) closeRef.current(); });
    for (const layer of ["places", "clusters"]) {
      m.on("mouseenter", layer, () => { m.getCanvas().style.cursor = "pointer"; });
      m.on("mouseleave", layer, () => { m.getCanvas().style.cursor = ""; });
    }
  }
  clip();
}

// Ինչ է անում այս ֆայլը. սրբավայրերի քարտեզի շերտերը (սահման, կլաստերներ, նշաններ, «Եղել եմ» կետեր) և սեղմումների մշակումը։
// Կանչում է places-map.tsx-ը (քարտեզի load-ի ժամանակ)։
