// Սպասքի լուսանկարները. բացվում են գլխավոր հոսքից դուրս (էջը չի կախում), թույլ հեռախոսում՝ փոքրացված։
import { SRGBColorSpace, TextureLoader, type Texture, type WebGLRenderer } from "three";
import type { Preset } from "./quality";

export function photoLoader(renderer: WebGLRenderer, { photo, anisotropy }: Preset, own: (texture: Texture) => void) {
  const loader = new TextureLoader();
  return async (url: string) => {
    const texture = await loader.loadAsync(url);
    own(texture);
    const image = texture.image as HTMLImageElement;
    await image.decode?.().catch(() => undefined);
    const k = photo / Math.max(image.naturalWidth, image.naturalHeight);
    if (k < 1) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(image.naturalWidth * k); canvas.height = Math.round(image.naturalHeight * k);
      const ctx = canvas.getContext("2d");
      if (ctx) { ctx.imageSmoothingQuality = "high"; ctx.drawImage(image, 0, 0, canvas.width, canvas.height); (texture as Texture<unknown>).image = canvas; }
    }
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(anisotropy, renderer.capabilities.getMaxAnisotropy());
    return texture;
  };
}

// Ինչ է անում այս ֆայլը. բերում է առարկայի լուսանկարները 3D-ի համար. կանչում է viewer.ts-ը։
