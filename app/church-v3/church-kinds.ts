import { textParts } from "../utils/text-parts";

/** Մեկ եկեղեցու նկարագրությունը. `facts`՝ «Ինչ է», «Պատմություն և նշանակություն» և այլն (վերնագիրը կարող է չլինել)։ */
export type ChurchKind = { church: string; kind: string; facts: { label: string; text: string }[] };
export type ChurchKinds = { intro: string; kinds: ChurchKind[]; /** Տեսակներ, որոնց եկեղեցին էջում չկա։ */ others: string[] };

/**
 * «Տեսակները» տեքստը (ադմինից խմբագրվող մեկ տեքստ)՝ մասերի։ Ձևը.
 *   ներածություն
 *   Մայր Տաճար — Էջմիածնատիպ (քառախորան)
 *   - Ինչ է. …
 *   - Պատմություն և նշանակություն. …
 * Առանց «—»-ի վերնագրի տակի ցանկը մնացած տեսակներն են։
 */
export function churchKinds(value: string): ChurchKinds {
  const intro: string[] = [], kinds: ChurchKind[] = [], others: string[] = [];
  let open: ChurchKind | null = null;
  for (const part of textParts(value)) {
    if (part.kind === "text") for (const line of part.text.split("\n").filter((item) => item.trim())) {
      const [church, kind] = line.split(" — ");
      open = kind ? { church: church.trim(), kind: kind.trim(), facts: [] } : null;
      if (open) kinds.push(open); else if (!kinds.length) intro.push(line.trim());
    } else if (!open) others.push(...part.items);
    else for (const item of part.items) {
      const [, label = "", text = item] = /^([^.։]{3,40})\. (.+)$/u.exec(item) ?? [];
      open.facts.push({ label, text });
    }
  }
  return { intro: intro.join("\n"), kinds, others };
}

// Ինչ է անում այս ֆայլը. բաժանում է եկեղեցիների տեսակների տեքստը՝ ամեն եկեղեցուն իր նկարագրությունը. կանչում է structure.tsx-ը։
