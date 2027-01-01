import { useEffect } from "react";

import type { SearchMaterial } from "../data/search-materials";

/** Հեռախոսում որոնելիս մուտք գործածի իր նշումները բերվում են առանձին (գրադարանի արդյունքը դրան չի սպասում)։ */
export function useSavedNotes(query: string, show: (materials: SearchMaterial[]) => void) {
  useEffect(() => {
    if (!query.trim()) return;
    const controller = new AbortController();
    void fetch(`/api/search-notes?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() as Promise<{ materials: SearchMaterial[] }> : null))
      .then((data) => { if (data?.materials.length && !controller.signal.aborted) show(data.materials); })
      .catch(() => {});
    return () => controller.abort();
  }, [query, show]);
}

// Ինչ է անում այս ֆայլը. բերում է «Իմ նշումներից» արդյունքները /api/search-notes-ից. կանչում է routes/search.tsx-ը։
