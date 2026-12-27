import type { ReactNode } from "react";
import divider2 from "../../assets/divider2.webp";

/**
 * «Կարգեր և վարքեր»-ի բոլոր էջերի վերնագիրը՝ մեկ ձևով (2026-12-22, տիրոջ որոշում).
 * մեջտեղում վերնագիր → զարդագիծ → կարճ ներածություն → (ըստ ցանկության) նշաններ/կոճակներ։
 */
export function ChurchHero({ title, intro, children }: { title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="mt-2 grid justify-items-center gap-2 px-1 text-center">
      <h1 className="m-0 max-w-[36rem] font-noto text-h1 font-semibold tracking-tight text-balance text-ink">{title}</h1>
      <img src={divider2} alt="" width={1200} height={126} decoding="async" className="h-5 w-full object-contain" />
      {intro ? <p className="m-0 max-w-[34rem] text-base leading-relaxed text-balance text-muted">{intro}</p> : null}
      {children ? <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">{children}</div> : null}
    </header>
  );
}

// Ինչ է անում այս ֆայլը. «Կարգեր և վարքեր»-ի էջերի միասնական վերնագիրը (ChurchHero)։
// Կանչում են /church, բաժնի, ուղեցույցի, մանրամասն, «Վարք եկեղեցում», տոնացույցի, ՀՏՀ և «Ի՞նչ անել» էջերը։
