import { env } from "cloudflare:workers";
import { Save, Send } from "lucide-react";
import { Form, Link, useNavigation } from "react-router";

import type { Route } from "./+types/admin-readings";
import { requireOwner, requireSameOrigin } from "../auth/admin.server";
import { RouteErrorPage } from "../components/error-page";
import { PageHeader, PageShell } from "../components/page-layout";
import { SiteNav } from "../components/site-nav";
import { fieldControl, fieldHint, fieldLabel, panelSection, primaryButton, smallButton } from "../components/ui-styles";
import { planDailyReadings } from "../data/clock.server";
import { botUsername } from "../data/telegram-bot.server";
import { getDailyReading, listDailyReadings, saveDailyReading, sendDailyReading, sendsDailyReadings } from "../data/daily-readings.server";
import { addDays, dayMonth, MONTHS, weekdayName } from "../utils/church-calendar";
import { checkReadings, type DailyReading } from "../utils/daily-readings";
import { yerevanDay } from "../utils/liturgy";

const DAY = /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/u;

export function meta() {
  return [{ title: "Օրվա ընթերցումներ — Կառավարում" }, { name: "robots", content: "noindex, nofollow" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await requireOwner(request, env.DB);
  const asked = new URL(request.url).searchParams.get("month") ?? "";
  const tomorrow = addDays(yerevanDay(), 1);
  const month = /^\d{4}-(?:0[1-9]|1[0-2])$/u.test(asked) ? asked : tomorrow.slice(0, 7);
  const on = sendsDailyReadings();
  if (on) await planDailyReadings();
  return { month, tomorrow, on, days: await listDailyReadings(env.DB, month) };
}

export async function action({ request }: Route.ActionArgs) {
  const admin = await requireOwner(request, env.DB);
  requireSameOrigin(request);
  const form = await request.formData();
  const day = String(form.get("day") ?? "");
  if (!DAY.test(day)) return { day, error: "Օրը սխալ է։" };
  if (form.get("intent") === "send") {
    const [failed, bot] = [await sendDailyReading(env.DB, day), await botUsername()];
    const from = bot ? `@${bot}` : "բոտը";
    if (!failed) return { day, done: `Ուղարկված է քո Telegram-ին (${from})։` };
    return { day, error: `Չուղարկվեց։ Telegram-ում գտիր ${from}, սեղմիր Start և կրկին փորձիր։ Պատճառը՝ ${failed}` };
  }
  const checked = checkReadings(String(form.get("readings") ?? "").slice(0, 6000));
  if (checked.wrong) return { day, error: `Չեմ ճանաչում տողը՝ «${checked.wrong}»։ Օրինակ՝ Եսայի 4.2-6` };
  if (!await getDailyReading(env.DB, day)) return { day, error: "Այս օրը բազայում չկա։" };
  const text = (name: string, limit: number) => String(form.get(name) ?? "").trim().slice(0, limit);
  await saveDailyReading(env.DB, { day, title: text("title", 300), readings: checked.text, note: text("note", 600) }, admin.email);
  return { day, done: "Պահված է։" };
}

const shiftMonth = (month: string, step: number) => {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + step, 1)).toISOString().slice(0, 7);
};

type Result = Route.ComponentProps["actionData"];

/** Մեկ օրը. փակ՝ ընթերցումների ցանկը, բացելիս՝ ուղղման ձևը և «Ուղարկել ինձ»։ */
function DayRow({ row, open, result, busy }: { row: DailyReading; open: boolean; result: Result; busy: boolean }) {
  const readings = row.readings.split("\n").filter((line) => line && !line.startsWith("#"));
  return (
    <details className="border-t border-edge pt-2 text-[0.875rem]" open={open}>
      <summary className="cursor-pointer leading-relaxed">
        <b>{dayMonth(row.day)}</b>, {weekdayName(row.day)}{row.note ? " · ⚠️ տարբերություն կա" : ""}
        <span className="block text-muted">{row.title || row.name}</span>
        <span className="block text-[0.8125rem] text-muted">{readings.length ? readings.join(" · ") : "Ընթերցում նշանակված չէ"}</span>
      </summary>
      <Form method="post" className="mt-3 grid gap-3 pb-3" preventScrollReset>
        <input type="hidden" name="day" value={row.day} />
        <label className={fieldLabel}>Քո վերնագիրը<input className={fieldControl} name="title" maxLength={300} defaultValue={row.title} /></label>
        <label className={fieldLabel}>Ընթերցումներ<textarea className={`${fieldControl} min-h-40 leading-relaxed`} name="readings" rows={Math.min(18, row.readings.split("\n").length + 1)} defaultValue={row.readings} /></label>
        <p className={fieldHint}>Ամեն տողում մեկ ընթերցում. «#»-ով սկսվող տողը ժամերգության անունն է։ «|»-ից հետո տոնացույցի համարներն են, եթե Նոր Էջմիածին Աստվածաշնչում ուրիշ են։</p>
        <label className={fieldLabel}>Նշում (միայն քեզ համար)<textarea className={fieldControl} name="note" rows={2} defaultValue={row.note} /></label>
        <div className="flex flex-wrap items-center gap-2">
          <button className={primaryButton} type="submit" name="intent" value="save" disabled={busy}><Save aria-hidden="true" size={16} />Պահել</button>
          <button className={smallButton} type="submit" name="intent" value="send" disabled={busy}><Send aria-hidden="true" size={14} />Ուղարկել ինձ հիմա</button>
        </div>
        <p role="status" className={`m-0 text-[0.8125rem] ${result && "error" in result ? "text-danger" : "text-success"}`}>{result ? ("error" in result ? result.error : result.done) : ""}</p>
      </Form>
    </details>
  );
}

/** Օրվա ընթերցումների բազան՝ ամիս առ ամիս. բոտը այստեղից է վերցնում վաղվա օրը 23:00-ին։ */
export default function AdminReadings({ loaderData, actionData }: Route.ComponentProps) {
  const { month, tomorrow, on, days } = loaderData;
  const busy = useNavigation().state !== "idle";
  const [year, index] = month.split("-").map(Number);
  return (
    <PageShell>
      <SiteNav />
      <PageHeader showSearch={false} backTo="/admin/guides" backLabel="Կարգեր և վարքեր" title={`Օրվա ընթերցումներ. ${MONTHS[index - 1]} ${year}`} />
      <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <p className="m-0 px-1 text-[0.875rem] leading-relaxed text-muted">
          {on ? "Բոտը ամեն օր 23:00-ին քեզ ուղարկում է վաղվա ընթերցումները։" : "Այս կայքի բոտը ընթերցումներ չի ուղարկում։"}{" "}
          Խմբում ոչինչ չի հրապարակվում։{" "}
          <Link className="text-gold-bright" to={`?month=${shiftMonth(month, -1)}`}>Նախորդ ամիս</Link> · <Link className="text-gold-bright" to="?">Վաղը</Link> · <Link className="text-gold-bright" to={`?month=${shiftMonth(month, 1)}`}>Հաջորդ ամիս</Link>
        </p>
        <section className={`${panelSection} grid gap-2`}>
          {days.length ? days.map((row) => (
            <DayRow key={row.day} row={row} open={row.day === tomorrow || row.day === actionData?.day} result={row.day === actionData?.day ? actionData : undefined} busy={busy} />
          )) : <p className="m-0 text-muted">Այս ամիսը բազայում չկա։</p>}
        </section>
      </div>
    </PageShell>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  return <RouteErrorPage error={error} />;
}

// Ինչ է անում այս ֆայլը. /admin/readings՝ օրվա ընթերցումների բազան տիրոջ համար (դիտել, ուղղել, փորձնական ուղարկել)։
// Տվյալները՝ data/daily-readings.server.ts, ուղարկումը ամեն օր 23:00-ին՝ workers/clock.ts։
