// Սպասքի բացատրությունը ներսի պատուհանի համար՝ նույն բառարանից, ինչ կայքի տեքստերում է։

export type VesselInfo = { word: string; meaning: string; picture: { src: string; to: string } };

/** Առարկա → բացատրություն։ Բառարանում նկարները տալիս է սպասքի բաժինը (vessels3d/words.ts). առանց դրա ցանկը դատարկ է։ */
export async function loadVesselInfo(): Promise<Map<string, VesselInfo>> {
  const found = new Map<string, VesselInfo>();
  try {
    const { terms } = await (await fetch("/api/glossary")).json() as { terms: Partial<VesselInfo>[] };
    for (const { word, meaning, picture } of terms) {
      const id = picture && new URLSearchParams(picture.to.split("?")[1]).get("item");
      if (id && word && meaning) found.set(id, { word: word[0].toUpperCase() + word.slice(1), meaning, picture });
    }
  } catch { /* կապ չկա՝ մոդելները երևում են, բացատրությունը՝ ոչ */ }
  return found;
}

// Ինչ է անում այս ֆայլը. բերում է սպասքի անունը, բացատրությունը, նկարն ու հղումը. կանչում է inside-stage.tsx-ը։
