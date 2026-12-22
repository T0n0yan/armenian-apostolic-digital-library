import { Bot, UserCheck } from "lucide-react";

import { BOT_GROUPS, botInfo, type BotGroup, type BotStats } from "../utils/bots";
import type { RealVisitorStats } from "../utils/visitor-geo";

const MONTHS = ["Հունվ", "Փետր", "Մարտ", "Ապր", "Մայիս", "Հունիս", "Հուլիս", "Օգոստ", "Սեպտ", "Հոկտ", "Նոյ", "Դեկ"];
const monthLabel = (month: string) => `${MONTHS[Number(month.slice(5, 7)) - 1] ?? month} ${month.slice(0, 4)}`;
const dayLabel = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1] ?? ""}`.trim();
// Նույն ձևը սերվերում և բրաուզերում (toLocaleString-ը տարբեր կարող է լինել և hydration-ը խախտել)։
const number = (value: number) => String(value).replace(/\B(?=(\d{3})+(?!\d))/gu, " ");

function Tile({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="grid gap-0.5 rounded-button border border-edge bg-subtle px-3 py-2.5">
      <span className="text-[0.7188rem] text-muted">{label}</span>
      <strong className="text-[1.375rem] leading-tight text-ink tabular-nums">{number(value)}</strong>
      {note ? <span className="text-[0.6875rem] text-faint">{note}</span> : null}
    </div>
  );
}

function Bar({ label, value, max, note }: { label: string; value: number; max: number; note?: string }) {
  return (
    <li className="grid grid-cols-[minmax(0,170px)_1fr_auto] items-center gap-2.5 text-[0.7812rem]">
      <span className="truncate text-ink" title={label}>{label}</span>
      <span className="h-2.5 overflow-hidden rounded-full bg-subtle"><span className="block h-full rounded-full bg-[linear-gradient(90deg,#b07d2e,#e2c27e)]" style={{ width: `${Math.max(3, (value / Math.max(1, max)) * 100)}%` }} /></span>
      <span className="tabular-nums text-muted">{number(value)}{note ? ` · ${note}` : ""}</span>
    </li>
  );
}

/**
 * Իրական այցելուներ. եզակի սարքեր, որոնք իրական գործողություն են արել (10 վրկ կամ ոլորել/սեղմել),
 * առանց ռոբոտների։ Մեկ սարքը 8 անգամ մտնի՝ 1։ Հովանավորներին ցույց տալու թվերը։
 */
export function RealVisitors({ stats }: { stats: RealVisitorStats }) {
  const max = Math.max(1, ...stats.months.map((row) => row.visitors));
  return (
    <div className="grid gap-3">
      <h3 className="m-0 flex items-center gap-2 text-[0.875rem]"><UserCheck aria-hidden="true" size={16} className="text-gold" /> Իրական այցելուներ</h3>
      <div className="grid grid-cols-2 gap-2 min-[620px]:grid-cols-5">
        <Tile label="Ընդամենը" value={stats.total} note={stats.since ? `${dayLabel(stats.since)}-ից` : undefined} />
        <Tile label="Վերջին 30 օրում" value={stats.month} />
        <Tile label="Վերջին 7 օրում" value={stats.week} />
        <Tile label="Այսօր" value={stats.today} />
        <Tile label="Վերադարձողներ" value={stats.returning} note="2 և ավելի օր" />
      </div>
      {stats.months.length > 1 ? (
        <ul className="m-0 grid list-none gap-1.5 p-0" aria-label="Ամիսներով">
          {stats.months.map((row) => <Bar key={row.month} label={monthLabel(row.month)} value={row.visitors} max={max} />)}
        </ul>
      ) : null}
      <p className="m-0 text-[0.75rem] leading-[1.125rem] text-faint">
        Հաշվվում է ամեն սարք մեկ անգամ (օրը մեկ անգամ ամենաշատը), միայն եթե էջը 10 վայրկյան բաց է եղել կամ ոլորել/սեղմել են։
        Ռոբոտները չեն հաշվվում։ Նույն հեռախոսի տարբեր բրաուզերները (օր.՝ Telegram և Safari) հաշվվում են առանձին։
      </p>
    </div>
  );
}

/** Ռոբոտներ. որ ռոբոտը քանի էջ է բացել (Google, Bing, GPTBot…), խմբերով։ */
export function BotVisits({ stats }: { stats: BotStats }) {
  const groups = new Map<BotGroup, Array<BotStats["rows"][number] & { name: string }>>();
  for (const row of stats.rows) {
    const info = botInfo(row.bot);
    groups.set(info.group, [...(groups.get(info.group) ?? []), { ...row, name: info.name }]);
  }
  const sum = (key: "today" | "week" | "month" | "total") => stats.rows.reduce((total, row) => total + row[key], 0);
  const max = Math.max(1, ...stats.rows.map((row) => row.month));
  return (
    <div className="grid gap-3">
      <h3 className="m-0 flex items-center gap-2 text-[0.875rem]"><Bot aria-hidden="true" size={16} className="text-gold" /> Ռոբոտներ (ինչքան են «ման եկել» կայքը)</h3>
      <div className="grid grid-cols-2 gap-2 min-[620px]:grid-cols-4">
        <Tile label="Էջեր այսօր" value={sum("today")} />
        <Tile label="Վերջին 7 օրում" value={sum("week")} />
        <Tile label="Վերջին 30 օրում" value={sum("month")} />
        <Tile label="Ընդամենը" value={sum("total")} note={stats.since ? `${dayLabel(stats.since)}-ից` : undefined} />
      </div>
      {stats.rows.length === 0 ? <p className="m-0 text-[0.7812rem] text-faint">Դեռ տվյալ չկա։</p> : (
        (Object.keys(BOT_GROUPS) as BotGroup[]).filter((group) => groups.has(group)).map((group) => (
          <div key={group} className="grid gap-1.5">
            <h4 className="m-0 text-[0.8125rem] text-muted">{BOT_GROUPS[group]}</h4>
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {groups.get(group)!.map((row) => (
                <Bar key={row.bot} label={row.name} value={row.month} max={max} note={`${number(row.total)} ընդամենը · վերջինը՝ ${dayLabel(row.lastDay)}`} />
              ))}
            </ul>
          </div>
        ))
      )}
      <p className="m-0 text-[0.75rem] leading-[1.125rem] text-faint">
        Գծի թիվը՝ վերջին 30 օրվա էջերը։ Հաշվվում են միայն էջերը (ոչ նկարները)։ AI ռոբոտների մի մասին Cloudflare-ը արգելում է,
        նրանք այստեղ քիչ կերևան կամ չեն երևա։
      </p>
    </div>
  );
}
