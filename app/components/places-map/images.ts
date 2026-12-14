import type { Map as MapInstance } from "maplibre-gl";

import { MAP_PALETTES, type MapTheme } from "../../utils/map-style";

export const VISIT_COLORS = { visited: "#3f8f5a", unvisited: "#b8483e" } as const;

/** A disc with a cross: the marker of a place with no drawing or photo; green once visited, red until then. */
export function crossImage(ratio: number, color: string) {
  const size = Math.round(34 * ratio);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  context.beginPath();
  context.arc(size / 2, size / 2, size / 2 - 2 * ratio, 0, Math.PI * 2);
  context.fillStyle = color;
  context.fill();
  context.lineWidth = 2 * ratio;
  context.strokeStyle = "#fbf4e4";
  context.stroke();
  // A cross drawn with lines, so no font is needed.
  context.strokeStyle = "#fff8e8";
  context.lineWidth = 2.4 * ratio;
  context.lineCap = "round";
  const c = size / 2;
  const arm = 7 * ratio;
  context.beginPath();
  context.moveTo(c, c - arm); context.lineTo(c, c + arm);
  context.moveTo(c - arm * 0.75, c - arm * 0.25); context.lineTo(c + arm * 0.75, c - arm * 0.25);
  context.stroke();
  return context.getImageData(0, 0, size, size);
}

/** A cover photo cut into a gold-ringed circle, the marker of a place with photos but no drawing. */
export async function photoImage(url: string, ratio: number) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();
  const size = Math.round(46 * ratio);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d")!;
  context.save();
  context.beginPath();
  context.arc(size / 2, size / 2, size / 2 - 3 * ratio, 0, Math.PI * 2);
  context.clip();
  const side = Math.min(image.width, image.height);
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size);
  context.restore();
  context.beginPath();
  context.arc(size / 2, size / 2, size / 2 - 1.5 * ratio, 0, Math.PI * 2);
  context.lineWidth = 3 * ratio;
  context.strokeStyle = "#c9a052";
  context.stroke();
  return context.getImageData(0, 0, size, size);
}

/** Drawings appear only this close (about half a kilometre across a phone screen); farther, the disc. */
export const DRAWING_ZOOM = 12;
/** A drawing's largest side on the map, in CSS pixels, whatever size the uploaded file is. */
const DRAWING_SIZE = 60;

/** A church's drawing scaled down to fit DRAWING_SIZE, sharp on the phone's screen. */
export async function drawingImage(url: string, ratio: number) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();
  const scale = (DRAWING_SIZE * ratio) / Math.max(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** Recolours the map for the site's light or dark theme. */
export function applyPalette(map: MapInstance, theme: MapTheme) {
  const colors = MAP_PALETTES[theme];
  const set = (layer: string, property: string, value: string) => { if (map.getLayer(layer)) map.setPaintProperty(layer, property as never, value as never); };
  set("land", "background-color", colors.land);
  set("water", "fill-color", colors.water);
  set("waterway", "line-color", colors.waterLine);
  set("roads-minor", "line-color", colors.minor);
  set("roads-secondary", "line-color", colors.major);
  set("roads-primary", "line-color", colors.major);
  set("roads-motorway", "line-color", colors.motorway);
  set("road-names", "text-color", colors.label);
  set("road-names", "text-halo-color", colors.halo);
  set("armenia-border", "line-color", colors.border);
}

// Ինչ է անում այս ֆայլը. քարտեզի նշանների նկարները (խաչով շրջան, լուսանկար, եկեղեցու նկար) և գույների փոխումը թեմայով։
// Կանչում են places-map.tsx-ը և places-map/layers.ts-ը։
