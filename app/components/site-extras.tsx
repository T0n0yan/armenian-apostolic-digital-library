import { NavigationProgress } from "./navigation-progress";
import { OfflineBar } from "./offline-bar";
import { SearchWindow } from "./search/search-window";

/** Ամեն էջում եղող մասերը՝ անցման գիծը, «Ինտերնետ չկա»-ն և որոնման պատուհանը։ */
export function SiteExtras() {
  return <><NavigationProgress /><OfflineBar /><SearchWindow /></>;
}

// Ինչ է անում այս ֆայլը. ամբողջ կայքի ընդհանուր մասերը մեկ տեղում. կանչում է root.tsx-ը։
