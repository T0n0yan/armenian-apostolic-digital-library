import { localDay } from "../../utils/local-day";

export const MONTHS = ["Հունվար", "Փետրվար", "Մարտ", "Ապրիլ", "Մայիս", "Հունիս", "Հուլիս", "Օգոստոս", "Սեպտեմբեր", "Հոկտեմբեր", "Նոյեմբեր", "Դեկտեմբեր"];
const WEEKDAYS = ["Երկ", "Երք", "Չոր", "Հնգ", "Ուրբ", "Շբթ", "Կիր"];

function level(count: number) {
  return count === 0 ? "bg-[rgb(160_130_90/14%)]" : count === 1 ? "bg-[rgb(217_181_111/50%)]" : count <= 3 ? "bg-[rgb(200_150_60/80%)]" : "bg-[rgb(176_125_46)]";
}

/** Days read in a month, as a calendar page with day numbers. */
export function MonthView({ days, month, today, selected, onSelect }: { days: Record<string, number>; month: Date; today: string | null; selected: string | null; onSelect: (day: string) => void }) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  return (
    <div className="grid grid-cols-7 gap-1.5 text-center">
      {WEEKDAYS.map((name) => <span key={name} className="text-[0.6562rem] font-semibold text-faint">{name}</span>)}
      {Array.from({ length: lead }, (_, index) => <span key={`lead-${index}`} />)}
      {Array.from({ length: count }, (_, index) => {
        const key = localDay(new Date(month.getFullYear(), month.getMonth(), index + 1));
        const read = days[key] ?? 0;
        const future = today !== null && key > today;
        return (
          <button key={key} type="button" disabled={future} onClick={() => onSelect(key)} aria-pressed={key === selected}
            className={`grid aspect-square cursor-pointer place-items-center rounded-control border-0 p-0 text-[0.7812rem] font-semibold tabular-nums transition-transform active:scale-95 disabled:cursor-default min-[860px]:text-[0.8438rem] ${future ? "bg-transparent text-faint/50" : read ? `${level(read)} text-[#2a1708]` : "bg-[rgb(160_130_90/10%)] text-muted"} ${key === selected ? "ring-2 ring-gold ring-offset-2 ring-offset-[var(--page-bg)]" : key === today ? "ring-1 ring-gold/70" : ""}`}
            title={read ? `${read} նյութ` : undefined}>
            {index + 1}
          </button>
        );
      })}
    </div>
  );
}

/** Weeks as columns (GitHub style) for longer ranges. */
export function WeeksView({ days, weeks }: { days: Record<string, number>; weeks: number }) {
  const end = new Date();
  const start = new Date(end);
  start.setDate(end.getDate() - ((end.getDay() + 6) % 7) - (weeks - 1) * 7);
  return (
    <div className="flex gap-[3px] overflow-x-auto pb-1 [direction:rtl] [scrollbar-width:none]">
      {Array.from({ length: weeks }, (_, offset) => weeks - 1 - offset).map((week) => (
        <div key={week} className="grid shrink-0 grid-rows-7 gap-[3px] [direction:ltr]">
          {Array.from({ length: 7 }, (_, weekday) => {
            const date = new Date(start);
            date.setDate(start.getDate() + week * 7 + weekday);
            const key = localDay(date);
            return <span key={key} className={`block size-[12px] rounded-[3px] ${date > end ? "opacity-0" : level(days[key] ?? 0)}`} title={`${key}՝ ${days[key] ?? 0}`} />;
          })}
        </div>
      ))}
    </div>
  );
}

// Ինչ է անում այս ֆայլը. ընթերցման օրացույցի ցանցերը. ամսվա էջ օրերի համարներով և երկար ժամանակահատվածի շաբաթներ (սյուներով)։
// Կանչում են reading-calendar.tsx-ը և reading-calendar/day-entries.tsx-ը (ամիսների անունները)։
