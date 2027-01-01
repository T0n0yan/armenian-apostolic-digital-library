import { useState } from "react";
import { formatArmenianDate } from "../../utils/armenian-date";
import type { Dates } from "./use-site-find";

/** «Սկսած / Մինչև»՝ բացվում է միայն օրացույցի կոճակով։ */
export function SearchDates({ dates, onDates }: { dates: Dates; onDates: (dates: Dates) => void }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <DateField label="Սկսած" value={dates.from} onChange={(from) => onDates({ ...dates, from })} />
      <DateField label="Մինչև" value={dates.to} onChange={(to) => onDates({ ...dates, to })} />
    </div>
  );
}

/** Ցույց է տալիս ընտրված օրը (կամ «Ընտրել»), ցանկացած տեղ սեղմելիս բացվում է օրացույցը։ */
function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [current, setCurrent] = useState(value);
  return (
    <label className="relative grid cursor-pointer gap-0.5 rounded-button border border-edge bg-control px-3 py-1.5 focus-within:border-[var(--gold)]">
      <span className="text-[0.6875rem] font-semibold text-muted">{label}</span>
      <span className={`text-[0.875rem] ${current ? "text-ink" : "text-faint"}`}>{formatArmenianDate(current) ?? "Ընտրել"}</span>
      <input className="absolute inset-0 cursor-pointer opacity-0" type="date" value={current} onChange={(event) => { setCurrent(event.target.value); onChange(event.target.value); }}
        onClick={(event) => { try { event.currentTarget.showPicker(); } catch { /* Հին բրաուզերը ինքն է բացում։ */ } }} />
    </label>
  );
}

// Ինչ է անում այս ֆայլը. որոնման ամսաթվի զտիչը. կանչում է search-body.tsx-ը։
