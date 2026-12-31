// Քարերը և գույները։ `stone`-ը կայքի նյութի անունն է (app/church3d/stone.ts), որ մոդելը կայքում նույն տեսքն ունենա։
import { CanvasTexture, Color, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import { drawStone, stoneOf, type StoneKind } from "../../../app/church3d/stone";

export type Look = { id: string; name: string; stone: string; color: string; group: "stone" | "roof" | "other"; metal?: number; glow?: number };
export const LOOKS: readonly Look[] = [
  { id: "patch", name: "Նարնջագույն տուֆ", stone: "patch", color: "#d28c69", group: "stone" },
  { id: "mixed", name: "Վարդագույն տուֆ", stone: "mixed", color: "#c79c82", group: "stone" },
  { id: "tuff", name: "Կարմիր տուֆ", stone: "tuff", color: "#bd9685", group: "stone" },
  { id: "aged", name: "Բաց շագանակագույն", stone: "aged", color: "#c2a488", group: "stone" },
  { id: "light", name: "Սպիտակավուն քար", stone: "aged-light", color: "#dcd2c0", group: "stone" },
  { id: "basalt", name: "Մոխրագույն բազալտ", stone: "basalt", color: "#a09a92", group: "stone" },
  { id: "black", name: "Սև քար", stone: "black", color: "#6d727c", group: "stone" },
  { id: "base", name: "Հիմքի մուգ քար", stone: "base", color: "#76706b", group: "stone" },
  { id: "roof", name: "Քարե տանիք", stone: "roof", color: "#a88f79", group: "roof" },
  { id: "roofdark", name: "Մուգ քարե տանիք", stone: "roof-dark", color: "#6f6d72", group: "roof" },
  { id: "tile", name: "Կարմիր կղմինդր", stone: "tile", color: "#b4553a", group: "roof" },
  { id: "plaster", name: "Սպիտակ սվաղ", stone: "smooth", color: "#eee6d8", group: "other" },
  { id: "wood", name: "Փայտ", stone: "wood", color: "#7d4a24", group: "other" },
  { id: "gold", name: "Ոսկեգույն", stone: "cross", color: "#d6a645", group: "other", metal: 0.55 },
  { id: "red", name: "Կարմիր կտոր", stone: "cloth", color: "#8e1f2b", group: "other" },
  { id: "white", name: "Սպիտակ կտոր", stone: "cloth-white", color: "#f5f1e8", group: "other" },
  { id: "marble", name: "Մարմար", stone: "smooth-marble", color: "#e4e1dc", group: "other" },
  { id: "iron", name: "Մուգ մետաղ", stone: "iron", color: "#3b3836", group: "other", metal: 0.5 },
  { id: "glass", name: "Ապակի", stone: "glass", color: "#8fb0c4", group: "other" },
  { id: "dark", name: "Մութ", stone: "dark", color: "#2a211b", group: "other" },
  { id: "light-in", name: "Լույս", stone: "glow", color: "#fff1c9", group: "other", glow: 0.9 },
];
const BY_ID = new Map(LOOKS.map((look) => [look.id, look]));
export const lookOf = (id: string) => BY_ID.get(id) ?? LOOKS[0];

const maps = new Map<StoneKind, CanvasTexture>(), ready = new Map<string, MeshStandardMaterial>();
function stoneMap(kind: StoneKind) {
  const old = maps.get(kind);
  if (old) return old;
  const { canvas, repeat } = drawStone(kind);
  const map = new CanvasTexture(canvas);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.setScalar(repeat);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  maps.set(kind, map);
  return map;
}

export function materialOf(id: string) {
  const old = ready.get(id);
  if (old) return old;
  const look = lookOf(id), kind = stoneOf(look.stone);
  const material = new MeshStandardMaterial({ name: look.stone, color: look.color, roughness: look.metal ? 0.45 : 0.95, metalness: look.metal ?? 0, map: kind && stoneMap(kind), flatShading: true });
  if (look.glow) { material.emissive = new Color(look.color); material.emissiveIntensity = look.glow; }
  ready.set(id, material);
  return material;
}

// Ինչ է անում այս ֆայլը. տալիս է քարերի գույնն ու հյուսվածքը. կանչում են stage.ts-ը, export.ts-ը և ընտրվածի վահանակը։
