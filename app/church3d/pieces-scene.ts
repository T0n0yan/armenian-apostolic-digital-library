// Եկեղեցու շուրջը շարժվող խաչքարերը. բերում է ցանկը (պահվածը կամ սկզբնականը) և դնում մոդելի կողքին։
import { Group, Mesh, MeshStandardMaterial, SRGBColorSpace } from "three";
import { readPieces, type Piece, type PieceColor, type PieceSet } from "./pieces";
import { buildPiece } from "./pieces-build";
import { wrapStone } from "./stone";

const SETS = import.meta.glob<PieceSet>("./pieces/*.json", { eager: true, import: "default" });
export const piecesUrl = (church: string) => `/api/church-pieces?church=${church}`;
/** Սկզբնական ցանկը՝ ինչպես մոդելն է պատրաստվել։ */
export const firstPieces = (church: string) => SETS[`./pieces/${church}.json`]?.pieces ?? [];

/** Տիրոջ պահած ցանկը. եթե չկա կամ կապ չկա՝ սկզբնականը։ */
export async function loadPieces(church: string, fresh = false): Promise<Piece[]> {
  try {
    const answer = await fetch(piecesUrl(church), { cache: fresh ? "reload" : "default", signal: AbortSignal.timeout(4000) });
    const { pieces } = await answer.json() as { pieces: unknown };
    return readPieces(pieces) ?? firstPieces(church);
  } catch { return firstPieces(church); }
}

/** `dress`՝ քարաշարը և գիշերային լույսը նյութին (types-models.ts)։ */
export function createPieces(dress: (material: MeshStandardMaterial) => void) {
  const group = new Group(), paints = new Map<string, MeshStandardMaterial>();
  let church = "";
  const paint = (color: PieceColor) => {
    const key = `${church}/${color}`, old = paints.get(key);
    if (old) return old;
    const material = new MeshStandardMaterial({ name: color, roughness: 0.92 });
    material.color.setRGB(...(SETS[`./pieces/${church}.json`]?.colors[color] ?? [0.6, 0.5, 0.42]), SRGBColorSpace);
    dress(material);
    paints.set(key, material);
    return material;
  };
  const clear = () => { group.traverse((node) => { if (node instanceof Mesh) node.geometry.dispose(); }); group.clear(); };
  return {
    group,
    /** Նկարում է ցանկը. `group.children`-ի հերթը նույնն է, ինչ ցանկինը։ */
    draw(id: string, list: readonly Piece[]) {
      church = id;
      clear();
      for (const piece of list) group.add(buildPiece(piece, paint, wrapStone));
    },
    dispose() { clear(); for (const material of paints.values()) material.dispose(); },
  };
}
export type Pieces = ReturnType<typeof createPieces>;

// Ինչ է անում այս ֆայլը. բեռնում և նկարում է եկեղեցու շուրջի խաչքարերը. կանչում է types-viewer.ts-ը, խմբագրելիս՝ նաև pieces-panel.tsx-ը։
