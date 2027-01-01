import { useId, type ReactNode } from "react";

import "../menu-tiles.css";

export function Choice<T extends string>({ value, options, onChange, columns = 3 }: {
  value: T; options: Array<{ value: T; label: string; icon?: ReactNode; sample?: ReactNode }>; onChange: (value: T) => void; columns?: number;
}) {
  const index = options.findIndex((option) => option.value === value);
  return (
    <div className="choice-box"><div className={`choice relative grid gap-1 rounded-card border border-edge bg-subtle p-1.5 ${columns === 4 ? "is-four" : ""}`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }} role="radiogroup">
      {/* Ընտրվածի ֆոնը սահում է (ինչպես «Իմ անկյունը»-ի ներդիրները)։ */}
      {index >= 0 ? (
        <span aria-hidden="true" className="tab-glider pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 rounded-button"
          style={{ width: `calc((100% - 12px - ${(columns - 1) * 4}px) / ${columns})`, transform: `translateX(calc(${index % columns} * (100% + 4px)))` }} />
      ) : null}
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            className={`relative z-[1] grid min-h-[58px] min-w-0 cursor-pointer justify-items-center content-center gap-1 rounded-button border-0 bg-transparent px-0 py-2 text-[0.6875rem] font-semibold outline-none transition-colors duration-300 focus-visible:ring-3 focus-visible:ring-[rgb(217_181_111/42%)] ${active ? "text-gold-bright" : "text-muted hover:text-ink"}`}
            type="button" role="radio" aria-checked={active} onClick={() => onChange(option.value)}
          >
            {option.sample ?? option.icon}
            {/* One line in every option, so the rows keep one height. */}
            <span className="max-w-full whitespace-nowrap text-center leading-tight tracking-[-0.02em]">{option.label}</span>
          </button>
        );
      })}
    </div></div>
  );
}

export function Setting({ icon, title, hint, children }: { icon: ReactNode; title: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <section className="paper-panel grid gap-3 px-3 py-3.5">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[rgb(217_181_111/38%)] bg-[rgb(217_181_111/10%)] text-gold-bright">{icon}</span>
        <div className="grid gap-0.5">
          <h2 className="m-0 font-sans text-[0.9375rem] font-bold text-ink">{title}</h2>
          {hint ? <p className="m-0 text-[0.7812rem] leading-snug text-muted">{hint}</p> : null}
        </div>
      </div>
      {children}
    </section>
  );
}

/** Անջատիչ՝ տեսանելի անունով (aria-labelledby), որ էկրանի ընթերցիչը կարդա, թե ինչ է միացնում։ */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  const id = useId();
  return (
    <button className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-control border border-edge bg-subtle px-3.5 py-2 text-left text-sm leading-snug font-semibold text-ink" type="button" role="switch" aria-checked={checked} aria-labelledby={id} onClick={() => onChange(!checked)}>
      <span id={id}>{label}</span>
      <span aria-hidden="true" className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-[linear-gradient(135deg,#e2c27e,#b07d2e)]" : "bg-[rgb(120_100_80/30%)]"}`}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] duration-200 ${checked ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

/*
 * Ինչ է անում այս ֆայլը. կարգավորումների ընդհանուր մասերը՝ քարտը (Setting), ընտրության կոճակները (Choice), անջատիչը (Switch)։
 * Օգտագործում են components/settings-panel.tsx-ը և settings/theme-setting.tsx-ը։
 */
