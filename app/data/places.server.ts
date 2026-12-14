// Սրբավայրերի մուտքի կետ. մասերը՝ app/data/places/ թղթապանակում (`rows`, `store`, `edit`, `submissions`, `photo-sizes`)։
export { placeRegion, type Place, type PlaceSubmission } from "./places/rows.server";
export { listPlaces, listPublicPlaceSummaries, getPlace, listBlocklist, addBlocklistWord, removeBlocklistWord, listVisitedIds, setVisited, listOpenSubmissions, dismissSubmission } from "./places/store.server";
export { createPlace, type PlaceFields, updatePlace, setPlacesPublished, setPlacePictures, deletePlace } from "./places/edit.server";
export { storePlaceFile, fetchTelegramFile, placeFromSubmission, applySubmissionToPlace } from "./places/submissions.server";
export { type PhotoSize, placePhotoSizes } from "./places/photo-sizes.server";

// Ինչ է անում այս ֆայլը. մեկ տեղից տալիս է սրբավայրերի (քարտեզի տեղերի) բազայի և ֆայլերի բոլոր գործողությունները։
// Կանչում են app/routes/places*.tsx, admin-place*.tsx, place*.tsx, church-points.ts, sitemap.ts և app/utils/place-names.ts ֆայլերը։
