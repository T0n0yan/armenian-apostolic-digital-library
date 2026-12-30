import { BookOpen, Check, X } from "lucide-react";
import { useOutsideClose } from "../utils/outside-close";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import { CategoryIcon } from "./category-icon";
import { REMINDER_RINGING_EVENT, REMINDERS_CHANGED_EVENT, cancelReminder, loadReminders, markReminderDone, markReminderRead, markReminderRung, snoozeReminder, useActiveReminders, type ActiveReminder } from "../utils/reminder-store";
import { materialIdFromShortPath, materialPath } from "../utils/material-path";

type Upcoming = ActiveReminder;
type Ducked = { media: HTMLMediaElement; volume: number; paused: boolean };

const ALARM_WINDOW_MS = 24 * 3_600_000;

/**
 * Quiets whatever is playing (a psalm, a video) so the bell is heard: the volume drops low, and
 * where the browser ignores volume (iOS) playback pauses. Returns how to put it back.
 */
function duckMedia(): Ducked[] {
  const ducked: Ducked[] = [];
  for (const media of document.querySelectorAll<HTMLMediaElement>("audio, video")) {
    if (media.paused || media.ended) continue;
    const entry = { media, volume: media.volume, paused: false };
    media.volume = Math.min(media.volume, 0.08);
    if (media.volume > 0.09) { media.pause(); entry.paused = true; }
    ducked.push(entry);
  }
  return ducked;
}

function restoreMedia(ducked: Ducked[]) {
  for (const { media, volume, paused } of ducked) {
    media.volume = volume;
    // Մինչ զանգը լսվում էր, մարդը կարող էր փակել նվագարկիչը կամ գնալ այլ էջ
    if (paused && media.isConnected) void media.play().catch(() => undefined);
  }
}

const COUNTDOWN_SECONDS = 5;
const REFRESH_MS = 10 * 60_000;
const BELL_URL = "/sounds/church-bell.mp3";

/**
 * The in-app alarm: while the library is open, a due reminder slides up with a five-second
 * countdown, then the church bell rings once. The reader can open the material or snooze it for
 * one or five minutes. (With the library closed or in the background, the bot's message or the phone's notification reminds instead.)
 */
export function ReminderAlarm() {
  const navigate = useNavigate();
  const [queue, setQueue] = useState<Upcoming[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const [phase, setPhase] = useState<"in" | "out">("in");
  const timers = useRef(new Map<string, number>());
  const bell = useRef<HTMLAudioElement | null>(null);
  const current = queue[0] ?? null;

  const recentlyRung = useRef(new Map<string, number>());
  const ring = useCallback((reminder: Upcoming) => {
    // A library left open in the background (a phone's home button, another tab) must not
    // claim the reminder: nobody would see it, and the server would skip the phone notification.
    // It rings here when the page is shown again, if the server hasn't sent it by then.
    if (document.visibilityState !== "visible") return;
    // The page's own timer and a push from the server can both announce the same reminder.
    const last = recentlyRung.current.get(reminder.materialId) ?? 0;
    if (Date.now() - last < 120_000) return;
    recentlyRung.current.set(reminder.materialId, Date.now());
    // Mark it rung right away so the bot doesn't also send it.
    void markReminderRung(reminder.materialId).then(() => window.setTimeout(() => void loadReminders({ fresh: true }), 500));
    setQueue((items) => items.some((item) => item.materialId === reminder.materialId) ? items : [...items, reminder]);
  }, []);

  const load = useCallback(async () => {
    if (document.visibilityState !== "visible") return;
    const reminders = await loadReminders();
    for (const timer of timers.current.values()) window.clearTimeout(timer);
    timers.current.clear();
    for (const reminder of reminders) {
      const startAt = Date.parse(reminder.at) - COUNTDOWN_SECONDS * 1000;
      if (startAt - Date.now() > ALARM_WINDOW_MS) continue;
      timers.current.set(reminder.materialId, window.setTimeout(() => ring(reminder), Math.max(0, startAt - Date.now())));
    }
  }, [ring]);

  // Phones only let a page play sound after a tap; the first tap anywhere unlocks the bell, but
  // only for a reader who has reminders (everyone else never downloads it).
  const activeReminders = useActiveReminders();
  const hasReminders = useRef(false);
  hasReminders.current = activeReminders.length > 0;
  useEffect(() => {
    const unlock = () => {
      const audio = bell.current;
      if (!audio || !hasReminders.current) return;
      if (!audio.src) audio.src = BELL_URL;
      audio.muted = true;
      void audio.play().then(() => { audio.pause(); audio.currentTime = 0; audio.muted = false; }).catch(() => { audio.muted = false; });
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, []);

  // A push that arrives while the library is open rings here too (see public/sw.js).
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; materialId?: string; title?: string; category?: string | null } | null;
      if (data?.type === "reminder" && data.materialId && document.visibilityState === "visible") ring({ materialId: data.materialId, at: new Date().toISOString(), repeat: "none", title: data.title ?? "", categoryName: data.category ?? null });
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => navigator.serviceWorker.removeEventListener("message", onMessage);
  }, [ring]);

  // Opening a reminded material counts as reading it.
  const location = useLocation();
  useEffect(() => {
    // Opening the material clears its rung reminder (long or short address: /psalm_169).
    const match = /^\/materials\/([^/]+)$/u.exec(location.pathname);
    const materialId = match ? decodeURIComponent(match[1]) : materialIdFromShortPath(location.pathname.slice(1));
    if (materialId) void markReminderRead(materialId, { quiet: true });
  }, [location.pathname]);

  useEffect(() => {
    // The bell is fetched only when it first rings (not on every page).
    bell.current = new Audio();
    bell.current.preload = "none";
    void load();
    const refresh = window.setInterval(load, REFRESH_MS);
    const onVisible = () => { if (document.visibilityState === "visible") void load(); };
    window.addEventListener(REMINDERS_CHANGED_EVENT, load);
    document.addEventListener("visibilitychange", onVisible);
    const pending = timers.current;
    return () => {
      window.clearInterval(refresh);
      window.removeEventListener(REMINDERS_CHANGED_EVENT, load);
      document.removeEventListener("visibilitychange", onVisible);
      for (const timer of pending.values()) window.clearTimeout(timer);
    };
  }, [load]);

  // Count down, then ring the bell once.
  useEffect(() => {
    if (!current) return;
    setPhase("in");
    let ducked = duckMedia();
    let restoreTimer = 0;
    const restore = () => { restoreMedia(ducked); ducked = []; };
    const ringsAt = Math.max(Date.now(), Date.parse(current.at));
    const tick = () => {
      const left = Math.max(0, Math.ceil((ringsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        window.clearInterval(interval);
        const audio = bell.current;
        const soundOn = (() => { try { return localStorage.getItem("library-alarm-sound") !== "off"; } catch { return true; } })();
        if (audio && soundOn) { if (!audio.src) audio.src = BELL_URL; audio.currentTime = 0; void audio.play().catch(() => undefined); }
        navigator.vibrate?.([120, 80, 120]);
        window.dispatchEvent(new Event(REMINDER_RINGING_EVENT));
        // Bring the psalm or video back once the bell has faded.
        restoreTimer = window.setTimeout(restore, 5_000);
      }
    };
    const interval = window.setInterval(tick, 250);
    tick();
    return () => { window.clearInterval(interval); window.clearTimeout(restoreTimer); restore(); };
  }, [current]);

  const dismiss = useCallback(() => {
    setPhase("out");
    window.setTimeout(() => setQueue((items) => items.slice(1)), 380);
  }, []);

  const snooze = async (minutes: 1 | 5) => {
    if (!current) return;
    const reminder = current;
    dismiss();
    // The snoozed ring is a new one: it must not be taken for a repeat of the one just shown.
    recentlyRung.current.delete(reminder.materialId);
    await snoozeReminder(reminder.materialId, minutes);
    const at = new Date(Date.now() + minutes * 60_000).toISOString();
    timers.current.set(reminder.materialId, window.setTimeout(() => ring({ ...reminder, at }), minutes * 60_000 - COUNTDOWN_SECONDS * 1000));
  };

  // Դրսում հպելը փակում է հիշեցումը (այն մնում է վերնագրի զանգակում)։
  const card = useRef<HTMLElement>(null);
  useOutsideClose(card, Boolean(current) && phase === "in", dismiss);

  if (!current) return null;
  const counting = secondsLeft > 0;
  const action = "min-h-10 cursor-pointer rounded-control border px-3 text-[0.7812rem] font-bold";
  return (
    <aside
      ref={card}
      className="top-toast fixed top-[calc(var(--tg-inset-top,0px)+12px)] right-[calc(var(--tg-inset-right,0px)+12px)] left-[calc(var(--tg-inset-left,0px)+12px)] z-[70] mx-auto grid max-w-[440px] gap-3 rounded-card border border-[rgb(217_181_111/45%)] paper-sheet p-4 shadow-[0_22px_60px_rgb(40_20_10/35%)]"
      data-phase={phase}
      role="alert"
      aria-label="Հիշեցում"
    >
      <div className="grid grid-cols-[48px_1fr_auto] items-center gap-3">
        <span className={`relative grid size-12 place-items-center rounded-full border border-[rgb(217_181_111/45%)] bg-[rgb(217_181_111/12%)] text-gold-bright`} aria-hidden="true">
          <CategoryIcon categoryId="" categoryName={current.categoryName} size={24} />
          {counting ? <span className="absolute -right-1 -bottom-1 grid size-6 place-items-center rounded-full bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] text-[0.75rem] font-bold text-[#2a1708] tabular-nums">{secondsLeft}</span> : null}
        </span>
        <div className="grid min-w-0 gap-0.5">
          <span className="text-sm font-semibold tracking-normal text-gold">{counting ? `Զանգը՝ ${secondsLeft} վայրկյանից` : "Ժամանակն է կարդալու"}</span>
          <strong className="line-clamp-2 text-[0.9062rem] leading-snug text-ink">{current.title}</strong>
        </div>
        <button className="grid size-9 cursor-pointer place-items-center self-start rounded-full border-0 bg-transparent text-muted" type="button" onClick={dismiss} aria-label="Փակել"><X aria-hidden="true" size={17} /></button>
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-2">
        <button
          className={`${action} inline-flex items-center justify-center gap-1.5 border-0 bg-[linear-gradient(135deg,#e2c27e,#b07d2e)] text-[#2a1708]`}
          type="button"
          onClick={() => { const id = current.materialId; void markReminderRead(id); dismiss(); navigate(materialPath(id, current.categoryName, { title: current.title })); }}
        >
          <BookOpen aria-hidden="true" size={16} /> Կարդալ
        </button>
        <button className={`${action} border-edge bg-subtle text-ink`} type="button" onClick={() => snooze(1)}>1 րոպեից</button>
        <button className={`${action} border-edge bg-subtle text-ink`} type="button" onClick={() => snooze(5)}>5 րոպեից</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className={`${action} inline-flex items-center justify-center gap-1.5 border-[rgb(74_160_96/45%)] bg-[rgb(74_160_96/12%)] text-[rgb(52_130_74)]`} type="button" onClick={() => { void markReminderDone(current.materialId); dismiss(); }}>
          <Check aria-hidden="true" size={15} /> Արդեն կարդացել եմ
        </button>
        <button className={`${action} border-edge bg-transparent text-muted`} type="button" onClick={() => { void cancelReminder(current.materialId); dismiss(); }}>
          Չեղարկել հիշեցումը
        </button>
      </div>
    </aside>
  );
}
