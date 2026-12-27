/** Աստվածաշնչի մեկ խոսքը՝ իր տեղով և բացատրությամբ, կամ սովորական պարբերություն (օր.՝ սրբի խոսքը)։ */
export type VersePart = { word: string; place: string; notes: string[] } | { text: string };

const VERSE = /^«(.+)»\s*\(([^()]+)\)[։:.]?$/su;

/** «Այսինքն՝»-ը պետք չէ. բացատրությունը հենց խոսքի տակն է։ */
const note = (line: string) => {
  const text = line.replace(/^Այսինքն՝\s*/u, "");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Բաժանում է տեքստը. «խոսք» (տեղը)։, տակի տողերը՝ բացատրությունը, դատարկ տողից հետո՝ նոր մաս։ */
export function verseParts(text: string): VersePart[] {
  return text.split(/\n\s*\n/u).flatMap((group) => {
    const parts: VersePart[] = [];
    for (const line of group.split("\n").map((item) => item.trim()).filter(Boolean)) {
      const [, word, place] = VERSE.exec(line) ?? [];
      const last = parts.at(-1);
      if (word) parts.push({ word, place, notes: [] });
      else if (last && "word" in last) last.notes.push(note(line));
      else parts.push({ text: line });
    }
    return parts;
  });
}

// Ինչ է անում այս ֆայլը. «Աստվածաշնչում գրված է» մասի տեքստը բաժանում է խոսքերի. կանչում է prose.tsx-ը։
