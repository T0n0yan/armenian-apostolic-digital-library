// Պահված նյութերի մուտքի կետ. մասերը՝ app/data/saved-materials/ թղթապանակում (`store`, `hydrate`)։
export { type SavedMaterial } from "./saved-materials/hydrate.server";
export { type SavedMaterialGroup, listSavedMaterialIds, listSavedMaterials, searchSavedMaterialNotes, groupSavedMaterials, setMaterialSaved } from "./saved-materials/store.server";

// Ինչ է անում այս ֆայլը. մեկ տեղից տալիս է պահված նյութերի ցանկը, որոնումը, խմբավորումը և պահել/հանելը։
// Կանչում են saved.tsx, search.tsx, material-page.server.ts և category-personal.server.ts ֆայլերը։
