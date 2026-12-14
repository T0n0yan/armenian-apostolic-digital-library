// Սպասքը արծաթից է (տիրոջ որոշում, 2026-12-14). ոսկեգույն լուսանկարից արված մոդելի գույնը՝ արծաթագույն։
import { CanvasTexture, type MeshStandardMaterial } from "three";

/** Նյութի լուսանկարը դարձնում է մոխրագույն (արծաթ). վերադարձնում է նոր տեքստուրան՝ հետո մաքրելու համար։ */
export function silverize(material: MeshStandardMaterial) {
  const map = material.map;
  const image = map?.image as CanvasImageSource & { width: number; height: number } | undefined;
  if (!map || !image?.width) return null;
  const canvas = document.createElement("canvas");
  canvas.width = image.width; canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.filter = "grayscale(1) brightness(1.12) contrast(1.06)";
  ctx.drawImage(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = map.colorSpace; texture.wrapS = map.wrapS; texture.wrapT = map.wrapT; texture.flipY = map.flipY; texture.anisotropy = map.anisotropy;
  material.map = texture;
  material.needsUpdate = true;
  return texture;
}

// Ինչ է անում այս ֆայլը. ոսկեգույն լուսանկարային մոդելը (աշտանակ) դարձնում է արծաթագույն. կանչում է viewer.ts-ը։
