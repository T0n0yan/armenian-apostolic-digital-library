import { useRouteLoaderData } from "react-router";

/** Ընթերցողը մուտք գործա՞ծ է (root loader-ից)։ Հյուրերը չունեն անձնական բաներ (այցեր, «Շարունակել»)։ */
export function useSignedIn() {
  return Boolean((useRouteLoaderData("root") as { signedIn?: boolean } | undefined)?.signedIn);
}

// Ինչ է անում այս ֆայլը. մեկ hook՝ արդյոք ընթերցողը մուտք է գործել։
// Կանչում են continue-reading.tsx, places-map.tsx և utils/place-visits.ts ֆայլերը։
