// Սեղմված GLB-ների բեռնիչը (meshopt), նկարները՝ հենց ֆայլի միջից։
import { Texture } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

/**
 * Սովորաբար GLTFLoader-ը ներսի նկարը բացում է «blob:» հասցեով, իսկ կայքի CSP-ն (connect-src) դա արգելում է,
 * և մոդելը սպիտակ է մնում։ Այստեղ նկարը կարդում ենք անմիջապես հիշողությունից՝ առանց հասցեի։
 */
export function createGlbLoader() {
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register((parser) => {
    parser.loadImageSource = async (index: number) => {
      const image = (parser.json.images as { bufferView: number; mimeType: string }[])[index];
      const bytes = await parser.getDependency("bufferView", image.bufferView) as ArrayBuffer;
      const texture = new Texture(await createImageBitmap(new Blob([bytes], { type: image.mimeType }), { premultiplyAlpha: "none" }));
      texture.needsUpdate = true;
      return texture;
    };
    return { name: "apostolic-images" };
  });
}

// Ինչ է անում այս ֆայլը. տալիս է բեռնիչը սպասքի թեթև մոդելների համար. կանչում են vessels.ts-ը և արհեստանոցի scan-layer.ts-ը։
