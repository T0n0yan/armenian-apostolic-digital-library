// Ինչ է գրված 3D պատուհանում, երբ մոդելը դեռ չկա. բեռնվում է, չբացվեց (կրկին փորձել), կամ սարքը 3D չունի։
import { RotateCw } from "lucide-react";

/** `wait`՝ բեռնվում է, `on`՝ երևում է, `failed`՝ չբացվեց (ինտերնետ, հիշողություն), `none`՝ սարքը 3D չի կարող։ */
export type StageState = "wait" | "on" | "failed" | "none";

/** `percent`՝ որքանն է բեռնվել. գծիկը տակն է, որ պարզ լինի՝ պատկերը դեռ վերջնականը չէ։ */
export function StageNotice({ state, percent, onRetry }: { state: StageState; percent: number; onRetry: () => void }) {
  if (state === "on") return null;
  if (state === "none") return <div className="guide-stage-notice"><p>Այս սարքը 3D մոդելը չի կարող ցույց տալ։</p></div>;
  if (state === "wait") return <div className="guide-stage-notice" data-wait>
    <p role="status">Եկեղեցին բեռնվում է…</p>
    <div className="guide-stage-load" role="progressbar" aria-label="Բեռնվել է" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}><span style={{ transform: `scaleX(${percent / 100})` }} /></div>
    <p className="guide-stage-percent" aria-hidden="true">{Math.round(percent)}%</p>
  </div>;
  return <div className="guide-stage-notice" role="alert">
    <p>Մոդելը չբացվեց։ Ստուգեք ինտերնետը։</p>
    <button type="button" className="pill-link" onClick={onRetry}><RotateCw aria-hidden="true" size={15} /> Կրկին փորձել</button>
  </div>;
}

// Ինչ է անում այս ֆայլը. 3D պատուհանի հաղորդագրությունները. կանչում են types-stage.tsx-ը և inside-stage.tsx-ը։
