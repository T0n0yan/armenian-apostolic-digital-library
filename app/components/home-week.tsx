import { useEffect, useState } from "react";
import { Link } from "react-router";

import { dayMonth, weekdayName, weekdayShort } from "../utils/church-calendar";
import { aroundToday, dayText, type WeekDay } from "../utils/home-week";
import { yerevanDay } from "../utils/liturgy";
import "./home-week.css";

const monthShort = (day: string) => `${dayMonth(day).split(" ")[1].slice(0, 3)}.`;
const calendarPath = (day: string) => `/church/calendar?year=${day.slice(0, 4)}&month=${Number(day.slice(5, 7))}#${day}`;

/** Շաբաթվա 7 օրը՝ այսօրը մեջտեղում, օրացույցի թերթիկի տեսքով. սեղմած օրվա տոնը երևում է տակը։ */
export function HomeWeek({ days }: { days: WeekDay[] }) {
  // Սերվերի օրը 4-րդն է. եթե էջը քեշից է, բացվելուց հետո դառնում է իսկական այսօրը։
  const [today, setToday] = useState(days[3].day);
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => {
    const check = () => { if (!document.hidden) setToday(yerevanDay()); };
    check();
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  const week = aroundToday(days, today);
  const center = week[3];
  const chosen = week.find((item) => item.day === picked) ?? center;
  return (<section className="home-week hero-rise hero-rise-delay" aria-label="Շաբաթվա տոները">
    <div className="home-week-days" role="group" aria-label="Ընտրել օրը">
      {week.map((item) => <button key={item.day} type="button" aria-pressed={item === chosen}
        aria-label={`${item === center ? "Այսօր, " : ""}${weekdayName(item.day).toLocaleLowerCase("hy")}, ${dayMonth(item.day)}, ${dayText(item)}`}
        data-today={item === center || undefined} data-feast={item.feast || undefined} onClick={() => setPicked(item.day)}>
        <small>{item === center ? monthShort(item.day) : weekdayShort(item.day)}</small>
        <b>{Number(item.day.slice(8))}</b>
      </button>)}
    </div>
    <p aria-live="polite"><Link to={calendarPath(chosen.day)} data-plain={chosen.lines.length ? undefined : ""}>
      {chosen.lines.length ? chosen.lines.map((line) => <span key={line}>{line}</span>) : dayText(chosen)}
    </Link></p>
  </section>);
}

// Ինչ է անում այս ֆայլը. գլխավոր էջի շաբաթվա օրերը և ընտրված օրվա տոնը. կանչում է routes/home.tsx-ը, օրերը՝ utils/home-week.ts։
