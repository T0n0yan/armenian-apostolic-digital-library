import { AlertCircle, ChevronLeft, ChevronRight, FileText, Headphones, ImageIcon, LoaderCircle, Pause, Play, RotateCcw, RotateCw, SkipForward, Video, X } from "lucide-react";
import { useDialogFocus } from "../hooks/use-dialog-focus";
import { lockScroll } from "../utils/scroll-lock";
import { followAdoptedAudio, onlyActive } from "../utils/adopted-audio";
import { createContext, memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router";

import type { MaterialMedia } from "../data/material-detail.server";

type PsalmLink = { id: string; number: number } | null;
/** The previous and next psalm, shown on a psalm's player (set by the material page). */
/** A picture's description: at most 125 characters, cut at a word (Telegram gives the whole post text). */
function shortAlt(text: string | null | undefined) {
  const clean = (text ?? "").replace(/\s+/gu, " ").trim();
  if (!clean) return "Նկար";
  return clean.length <= 125 ? clean : `${clean.slice(0, 122).replace(/\s+\S*$/u, "")}…`;
}

export const PsalmNavContext = createContext<{ previous: PsalmLink; next: PsalmLink } | null>(null);

function PsalmStep({ link, direction }: { link: PsalmLink; direction: "previous" | "next" }) {
  if (!link) return <span className="size-11" aria-hidden="true" />;
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  return (
    <Link prefetch="intent" className="grid size-11 place-items-center rounded-full border border-edge bg-subtle text-gold-bright no-underline" to={materialPath(link.id, "category_psalms", { psalm: link.number })} aria-label={`Սաղմոս ${link.number}`} title={`Սաղմոս ${link.number}`}>
      <Icon aria-hidden="true" size={20} />
    </Link>
  );
}
import { useVideoPoster } from "../utils/video-frame";
import { browserCanPlay, isRetryableMediaError, mediaPlaybackLabel, mediaPlaybackStateForEvent, mediaSources, type MediaPlaybackState } from "../utils/media-playback";
import { materialPath } from "../utils/material-path";
import { dockVideo, enableAutoPip, takeDockedVideo } from "../utils/video-dock";
import { adoptDockedAudio, dockAudio, takeDockedAudio } from "../utils/audio-dock";
import { cancelPsalmCountdown, getPsalmCountdown, onPsalmAdvance, psalmTitle, stepPsalm, watchPsalmAudio } from "../utils/psalm-chain";
import { PsalmCountdownRing, usePsalmCountdown } from "./psalm-countdown";
import { watchVideoPosition } from "../utils/video-position";
import { momentFromSearch } from "../utils/video-moments";

function durationLabel(seconds: number | null) {
  if (!seconds || seconds < 0) return null;
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

function Waveform({ encoded }: { encoded: string }) {
  let values: number[] = [];
  try {
    const binary = atob(encoded.replace(/-/gu, "+").replace(/_/gu, "/"));
    values = Array.from(binary, (character) => character.charCodeAt(0)).slice(0, 48);
  } catch { /* Invalid Telegram waveform metadata is ignored safely. */ }
  if (values.length === 0) return null;
  return <span className="flex h-7 items-center gap-px overflow-hidden" aria-hidden="true">{values.map((value, index) => <span className="w-1 shrink-0 rounded-full bg-gold/55" style={{ height: `${Math.max(3, Math.round(value / 255 * 26))}px` }} key={`${index}-${value}`} />)}</span>;
}

function PlaybackStatus({ state, onRetry }: { state: MediaPlaybackState; onRetry: () => void }) {
  const busy = state === "initial" || state === "metadata" || state === "buffering" || state === "seeking";
  const failed = state.startsWith("error");
  // The player itself shows loading; only a failure needs words (and a retry button).
  const visible = failed;
  return (
    <div
      hidden={!visible}
      className="flex min-h-10 items-center justify-between gap-3 border-t border-white/10 bg-[rgb(10_7_12/88%)] px-3 py-2 text-[0.6875rem] text-white/78"
      data-media-state={state}
      aria-busy={busy}
    >
      <span className="inline-flex min-w-0 items-center gap-2" role="status" aria-live="polite" aria-atomic="true">
        {busy ? <LoaderCircle className="shrink-0 motion-safe:animate-spin" aria-hidden="true" size={14} /> : failed ? <AlertCircle className="shrink-0 text-gold" aria-hidden="true" size={14} /> : null}
        <span>{mediaPlaybackLabel(state)}</span>
      </span>
      {isRetryableMediaError(state) ? (
        <button className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-control border border-white/15 bg-white/8 px-3 font-bold text-white" type="button" onClick={onRetry}>
          <RotateCw aria-hidden="true" size={14} /> Կրկին փորձել
        </button>
      ) : null}
    </div>
  );
}

function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** Custom audio controls: large play button, scrubber with elapsed/remaining time, ±15 s skips. */
function AudioControls({ elementRef, state, fallbackDuration, audio }: {
  elementRef: React.RefObject<HTMLMediaElement | null>;
  state: MediaPlaybackState;
  fallbackDuration: number | null;
  /** Սաղմոսի նվագարկիչը՝ հաջորդ սաղմոսի հաշվարկի համար։ */
  audio: HTMLAudioElement | null;
}) {
  const countdown = usePsalmCountdown(audio);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(fallbackDuration ?? 0);
  const [paused, setPaused] = useState(true);
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const sync = () => {
      setTime(element.currentTime);
      if (Number.isFinite(element.duration) && element.duration > 0) setDuration(element.duration);
      setPaused(element.paused);
    };
    const events = ["timeupdate", "durationchange", "loadedmetadata", "play", "pause", "ended", "seeked"];
    for (const name of events) element.addEventListener(name, sync);
    sync();
    return () => { for (const name of events) element.removeEventListener(name, sync); };
  }, [elementRef]);
  const element = () => elementRef.current;
  const toggle = () => {
    // Հաշվարկի ժամանակ կոճակը հաջորդ սաղմոսը միացնում է հիմա։
    if (countdown && audio) { void stepPsalm(audio, 1); return; }
    const media = element();
    if (!media) return;
    if (media.paused) void media.play().catch(() => {});
    else media.pause();
  };
  const seekTo = (seconds: number) => {
    const media = element();
    if (!media) return;
    media.currentTime = Math.max(0, Math.min(seconds, duration || seconds));
  };
  const busy = !paused && (state === "buffering" || state === "seeking" || state === "metadata");
  const progress = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;
  const skip = "grid size-11 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-gold-bright outline-none transition-colors hover:bg-subtle focus-visible:ring-2 focus-visible:ring-[rgb(217_181_111/45%)]";
  return (
    <div className="grid w-full gap-3">
      <div className="grid gap-1.5">
        <input
          className="audio-scrubber w-full"
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(time, duration || 0)}
          onChange={(event) => seekTo(Number(event.currentTarget.value))}
          style={{ "--progress": `${progress}%` } as React.CSSProperties}
          aria-label="Նվագարկման դիրք"
          // TalkBack-ը կարդում է «1:05 / 3:40», ոչ թե «65.3»։
          aria-valuetext={`${clock(time)} / ${clock(duration)}`}
          // Սլաքներով՝ 5 վայրկյան (step-ը 0.1 է, որ մատով քաշելը սահուն լինի)։
          onKeyDown={(event) => {
            const delta = event.key === "ArrowRight" || event.key === "ArrowUp" ? 5 : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -5 : 0;
            if (!delta || !duration) return;
            event.preventDefault();
            seekTo(Math.min(duration, Math.max(0, time + delta)));
          }}
        />
        <div className="flex justify-between text-[0.6875rem] text-faint tabular-nums">
          <span>{clock(time)}</span>
          <span>−{clock(Math.max(0, duration - time))}</span>
        </div>
      </div>
      <div className="flex items-center justify-center gap-5">
        <button className={skip} type="button" onClick={() => seekTo(time - 15)} aria-label="15 վայրկյան ետ">
          <RotateCcw aria-hidden="true" size={21} strokeWidth={1.8} />
        </button>
        <span className="relative grid">
        {countdown ? <PsalmCountdownRing /> : null}
        <button
          className="grid size-[60px] cursor-pointer place-items-center rounded-full border-0 bg-[linear-gradient(160deg,#e4bd70,#b08035)] text-[#2b1a0b] shadow-[0_10px_24px_rgb(120_80_20/35%),inset_0_1px_0_rgb(255_255_255/45%)] outline-none transition-transform active:scale-95 focus-visible:ring-4 focus-visible:ring-[rgb(217_181_111/40%)]"
          type="button"
          onClick={toggle}
          aria-label={countdown ? `Միացնել Սաղմոս ${countdown.next}-ը հիմա` : paused ? "Նվագարկել" : "Դադարեցնել"}
        >
          {countdown ? <SkipForward aria-hidden="true" size={24} fill="currentColor" />
            : busy ? <LoaderCircle className="motion-safe:animate-spin" aria-hidden="true" size={24} />
            : paused ? <Play aria-hidden="true" size={24} fill="currentColor" className="translate-x-0.5" />
              : <Pause aria-hidden="true" size={24} fill="currentColor" />}
        </button>
        </span>
        <button className={skip} type="button" onClick={() => seekTo(time + 15)} aria-label="15 վայրկյան առաջ">
          <RotateCw aria-hidden="true" size={21} strokeWidth={1.8} />
        </button>
      </div>
      {countdown ? (
        // div, ոչ p. սաղմոսի էջում p-երը աղոթքագրքի տառատեսակով են (.prayer-text)։
        <div className="flex items-center justify-center gap-3 font-sans text-[0.8125rem] text-muted" role="status">
          <span className="tabular-nums">Հաջորդը՝ <strong className="font-semibold text-gold-bright">Սաղմոս {countdown.next}</strong> · {countdown.seconds}</span>
          <button className="min-h-9 cursor-pointer rounded-control border border-edge bg-subtle px-3 text-[0.75rem] font-bold text-gold-bright" type="button" onClick={cancelPsalmCountdown}>Չեղարկել</button>
        </div>
      ) : null}
    </div>
  );
}

type PsalmInfo = { number: number; path: string; next: number | null; previous: number | null };

function StreamingMedia({ asset, kind, ratio, psalm: psalmProp }: { asset: MaterialMedia; kind: "audio" | "video"; ratio?: string; psalm?: PsalmInfo }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const psalm = useMemo(() => psalmProp, [psalmProp?.number, psalmProp?.path, psalmProp?.next, psalmProp?.previous]);
  const elementRef = useRef<HTMLMediaElement | null>(null);
  const navigate = useNavigate();
  const routerLocation = useLocation();
  // Սաղմոսների շղթա. ներքևի գոտուց եկած նվագարկիչը (նույն սաղմոսը), որը էջը վերցնում է իրենի փոխարեն։
  const slotRef = useRef<HTMLSpanElement | null>(null);
  const adoptedRef = useRef(false);
  const [activeAudio, setActiveAudio] = useState<HTMLAudioElement | null>(null);
  const [state, setState] = useState<MediaPlaybackState>("initial");
  // Posters come from inside the video when its first frame is black (fade-in).
  const { poster: capturedPoster, ref: posterRef } = useVideoPoster(kind === "video" ? asset.url : null, kind === "video" ? asset.thumbnailUrl : null);
  const poster = capturedPoster ?? undefined;
  // Էջից հեռանալիս ref-ը չի զրոյացվում. գոտին պետք է ստանա հենց նվագող նվագարկիչը (իրենը կամ վերցրածը)։
  const ref = useCallback((element: HTMLMediaElement | null) => { if (element && !adoptedRef.current) elementRef.current = element; }, []);
  // A file that fails to load is tried again from the next address (the site's own /media copy,
  // then a fresh request); the reader only sees an error once every address has failed.
  const [attempt, setAttempt] = useState(0);
  const [sourceIndex, setSourceIndex] = useState(0);
  const sources = useMemo(() => (asset.url ? mediaSources(asset.url, asset.fallbackUrl, attempt) : []), [asset.url, asset.fallbackUrl, attempt]);
  const resume = useRef<{ time: number; play: boolean } | null>(null);
  const failed = state.startsWith("error");
  const updateFromCanPlay = (event: SyntheticEvent<HTMLMediaElement>) => {
    const paused = event.currentTarget.paused;
    setState((current) => mediaPlaybackStateForEvent(current, "can-play", { paused }));
  };
  // Follow "01:21"-style links in the text; only the page's first player responds.
  useEffect(() => {
    const onSeek = (event: Event) => {
      const element = elementRef.current;
      const seconds = (event as CustomEvent<{ seconds: number }>).detail?.seconds;
      if (!element || typeof seconds !== "number" || document.querySelector("video, audio") !== element) return;
      element.currentTime = Math.max(0, Math.min(seconds, Number.isFinite(element.duration) ? element.duration - 0.5 : seconds));
      element.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      void element.play().catch(() => {});
    };
    window.addEventListener("library:seek", onSeek);
    return () => window.removeEventListener("library:seek", onSeek);
  }, []);
  const retry = useCallback(() => {
    const element = elementRef.current;
    if (element && element.currentTime > 0) resume.current = { time: element.currentTime, play: false };
    setState((current) => mediaPlaybackStateForEvent(current, "retry"));
    setAttempt((current) => current + 1);
    setSourceIndex(0);
  }, []);
  // Փոքր պատուհանը (PiP) նվագարկիչի ներսի կոճակով է (բրաուզերինը). առանձին կոճակ չկա։
  useEffect(() => {
    const element = elementRef.current;
    if (kind !== "video" || !(element instanceof HTMLVideoElement)) return;
    element.setAttribute("autopictureinpicture", "");
    enableAutoPip();
    // Նույն տեսանյութը անկյունում էր նվագում. շարունակել այստեղ նույն տեղից։
    const docked = takeDockedVideo(sources);
    if (docked && docked.time > 0) {
      resume.current = docked;
      if (element.readyState >= HTMLMediaElement.HAVE_METADATA) resumeAfterSwitch(element);
    }
    // Հղումը կոնկրետ պահից է (?t=521)՝ կանգնել այնտեղ. «նվագարկել» սեղմելիս սկսվում է հենց այդտեղից։
    const moment = momentFromSearch(window.location.search);
    if (!docked && moment && document.querySelector("video, audio") === element) {
      resume.current = { time: moment, play: false };
      if (element.readyState >= HTMLMediaElement.HAVE_METADATA) resumeAfterSwitch(element);
    }
    // Վերջին դիտած տեղը պահվում է, և էջը նորից բացելիս շարունակվում է այնտեղից։
    if (asset.url) watchVideoPosition(element, asset.url);
    // Միայն առաջին բացվելիս. աղբյուրի փոխվելը (retry) նոր տեսանյութ չէ։
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);
  // Ձայնագրություն. նույն նյութը ներքևի գոտում էր նվագում՝ շարունակել այստեղ նույն տեղից։
  useEffect(() => {
    const element = elementRef.current;
    if (kind !== "audio" || !element) return;
    // Գոտում հենց այս սաղմոսն է՝ վերցնել նույն նվագարկիչը, որ չկանգնի (iPhone-ը նորը չէր միացնի)։
    const adopted = psalm && slotRef.current ? adoptDockedAudio(sources, slotRef.current) : null;
    if (adopted) {
      adoptedRef.current = true;
      elementRef.current = adopted;
      setActiveAudio(adopted);
      return followAdoptedAudio(adopted, setState);
    }
    setActiveAudio(element instanceof HTMLAudioElement ? element : null);
    // Նախորդ սաղմոսը ավարտվեց և բացեց այս էջը, բայց նվագարկիչը չհասավ՝ փորձել այստեղ։
    if (psalm && (routerLocation.state as { autoplay?: boolean } | null)?.autoplay) void element.play().catch(() => {});
    const docked = takeDockedAudio(sources);
    if (docked && docked.time > 0) {
      resume.current = docked;
      // preload="none" է. play()-ը բեռնում է, իսկ loadedmetadata-ում տեղը վերականգնվում է։
      if (docked.play) void element.play().catch(() => {});
      else element.load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);
  // Էջից հեռանալիս նվագող ձայնագրությունը չի կանգնում. ներքևում երևում է կառավարման գոտին։
  useLayoutEffect(() => {
    if (kind !== "audio") return;
    const href = location.pathname;
    const heading = document.querySelector<HTMLElement>("article[data-highlight-title]")?.dataset.highlightTitle;
    // Սաղմոսը ճանաչում են համարով. «Սաղմոս 47»։
    const number = /^\/psalms\/(\d+)/.exec(href)?.[1];
    const title = number ? psalmTitle(Number(number)) : heading || asset.title || asset.altText || "Ձայնագրություն";
    return () => {
      // Հենց այս պահին նվագողը (սաղմոսների շղթայում նույն նվագարկիչը արդեն հաջորդ սաղմոսն է)։
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const element = elementRef.current;
      if (!(element instanceof HTMLAudioElement)) return;
      const chained = element.dataset.psalm;
      dockAudio(element, chained ? psalmTitle(Number(chained)) : title, element.dataset.psalmPath || href);
    };
  }, [kind, asset.title, asset.altText]);
  // Էջից հեռանալիս նվագող տեսանյութը չի կանգնում. տեղափոխվում է էկրանի անկյուն։
  useLayoutEffect(() => {
    if (kind !== "video") return;
    const element = elementRef.current;
    const label = asset.altText || asset.title || "Տեսանյութ";
    // Էջի հասցեն վերցվում է հիմա, քանի որ հեռանալիս այն արդեն նորն է։
    const href = location.pathname;
    return () => { if (element instanceof HTMLVideoElement) dockVideo(element, label, href); };
  }, [kind, asset.altText, asset.title]);
  // Սաղմոսների շղթա. ավարտվելուց հետո հաշվարկ և հաջորդը (utils/psalm-chain.ts)։
  useEffect(() => {
    if (!psalm || !activeAudio) return;
    watchPsalmAudio(activeAudio, psalm);
    // Հաջորդը սկսեց նվագել այս նվագարկչով՝ բացել նրա էջը (այն կվերցնի նույն նվագարկիչը)։
    return onPsalmAdvance((audio, info) => {
      if (audio === activeAudio && audio.isConnected) void navigate(info.path, { state: { autoplay: true } });
    });
  }, [psalm, activeAudio, navigate]);
  // Էջից գնալը հաշվարկը չեղարկում է։
  useEffect(() => () => { if (activeAudio && getPsalmCountdown()?.audio === activeAudio) cancelPsalmCountdown(); }, [activeAudio]);
  // Coming back online retries by itself.
  useEffect(() => {
    if (!failed) return;
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [failed, retry]);
  // After a switch to another address, carry on from where the failed one stopped.
  const resumeAfterSwitch = (element: HTMLMediaElement) => {
    const position = resume.current;
    resume.current = null;
    if (!position) return;
    element.currentTime = position.time;
    if (position.play) void element.play().catch(() => {});
  };
  const common = onlyActive(elementRef, {
    src: sources[Math.min(sourceIndex, sources.length - 1)],
    controls: true,
    // Ձայնագրությունը չի բեռնվում, մինչև «Լսել» չսեղմեն (հեռախոսում սաղմոսի էջը 2.5 ՄԲ-ով
    // թեթևանում է). տևողությունը ցույց է տրվում Telegram-ի տվյալից (fallbackDuration)։
    preload: kind === "audio" ? "none" as const : "metadata" as const,
    onLoadStart: () => setState((current) => mediaPlaybackStateForEvent(current, "load-start")),
    onLoadedMetadata: (event: SyntheticEvent<HTMLMediaElement>) => {
      const element = event.currentTarget;
      resumeAfterSwitch(element);
      const paused = element.paused;
      setState((current) => mediaPlaybackStateForEvent(current, "metadata-ready", { paused }));
    },
    onCanPlay: updateFromCanPlay,
    onWaiting: () => setState((current) => mediaPlaybackStateForEvent(current, "waiting")),
    onStalled: () => setState((current) => mediaPlaybackStateForEvent(current, "stalled")),
    onSeeking: () => setState((current) => mediaPlaybackStateForEvent(current, "seeking")),
    onSeeked: (event: SyntheticEvent<HTMLMediaElement>) => {
      const paused = event.currentTarget.paused;
      setState((current) => mediaPlaybackStateForEvent(current, "seeked", { paused }));
    },
    onPlaying: () => {
      setState((current) => mediaPlaybackStateForEvent(current, "playing"));
      // Լսված աուդիոն պահվում է հեռախոսում (service worker), որ հաջորդ անգամ ինտերնետ չծախսի։ Վիդեոն՝ ոչ։
      if (asset.kind !== "video" && asset.kind !== "animation" && asset.url) {
        navigator.serviceWorker?.controller?.postMessage({ type: "keep-audio", url: asset.url, fetchUrl: asset.fallbackUrl ?? asset.url });
      }
    },
    onPause: (event: SyntheticEvent<HTMLMediaElement>) => {
      const seeking = event.currentTarget.seeking;
      const hasCurrentData = event.currentTarget.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
      setState((current) => mediaPlaybackStateForEvent(current, "pause", {
        seeking,
        hasCurrentData,
      }));
    },
    onError: (event: SyntheticEvent<HTMLMediaElement>) => {
      const element = event.currentTarget;
      // Շղթան արդեն այլ սաղմոս է նվագում այս նվագարկչով. նրա սխալը psalm-chain-ն է մշակում։
      if (psalm && element.dataset.psalm && Number(element.dataset.psalm) !== psalm.number) return;
      const errorCode = element.error?.code ?? null;
      if (errorCode !== 1 && sourceIndex < sources.length - 1) {
        if (element.currentTime > 0) resume.current = { time: element.currentTime, play: state === "playing" || state === "buffering" };
        setSourceIndex(sourceIndex + 1);
        setState("metadata");
        return;
      }
      const canPlayType = browserCanPlay(element, asset.mimeType);
      setState((current) => mediaPlaybackStateForEvent(current, "error", { errorCode, canPlayType }));
    },
  });

  return (
    <div ref={kind === "video" ? (posterRef as React.RefObject<HTMLDivElement>) : undefined} className={kind === "video" ? "overflow-hidden rounded-card border border-edge bg-[radial-gradient(circle_at_30%_20%,rgb(217_181_111/18%),transparent_55%),linear-gradient(150deg,#2a1633,#120a17)] shadow-card" : "grid min-w-0 gap-2.5"}>
      {kind === "video" ? (
        <video controlsList="nodownload"
          {...common}
          ref={ref}
          className="block max-h-[74svh] w-full bg-transparent object-contain"
          playsInline
          poster={poster}
          style={{ aspectRatio: ratio }}
          aria-label={asset.altText || "Telegram հրապարակման տեսանյութ"}
        >
          Բրաուզերդ չի աջակցում տեսանյութը։
        </video>
      ) : (
        <>
          {/* Գոտուց վերցրած նվագարկիչը դրվում է այստեղ, իրենից առաջ (ընդգծումը գտնում է էջի առաջին audio-ն)։ */}
          {psalm ? <span ref={slotRef} hidden /> : null}
          <audio controlsList="nodownload"
            {...common}
            controls={false}
            ref={ref}
            className="hidden"
            aria-label={asset.altText || (asset.kind === "voice" ? "Telegram ձայնային հաղորդագրություն" : "Telegram հրապարակման աուդիո")}
          />
          <AudioControls key={activeAudio && adoptedRef.current ? "adopted" : "own"} elementRef={elementRef} state={state} fallbackDuration={asset.duration} audio={psalm ? activeAudio : null} />
        </>
      )}
      <PlaybackStatus state={state} onRetry={retry} />
    </div>
  );
}

function PendingMedia({ asset }: { asset: MaterialMedia }) {
  const Icon = asset.kind === "video" || asset.kind === "animation"
    ? Video
    : asset.kind === "audio" || asset.kind === "voice"
      ? Headphones
      : asset.kind === "document"
        ? FileText
        : ImageIcon;
  const message = asset.status === "failed" || asset.status === "missing"
      ? "Մեդիան առայժմ հասանելի չէ։"
      : "Մեդիան բեռնվում է Telegram-ից…";
  return (
    <div className="grid min-h-[180px] place-items-center rounded-card border border-dashed border-edge bg-subtle p-6 text-center text-muted">
      <span className="grid justify-items-center gap-3">
        <Icon aria-hidden="true" className="text-gold" size={30} strokeWidth={1.5} />
        <span className="max-w-[280px] text-[0.75rem] leading-[1.6]">{message}</span>
      </span>
    </div>
  );
}

/** A picture over the whole screen; a tap anywhere, the close button or Esc closes it. */
function PhotoViewer({ source, fallback, alt, onClose }: { source: string; fallback?: string; alt: string; onClose: () => void }) {
  // Tab-ը մնում է պատուհանում, փակվելիս focus-ը վերադառնում է նկարին (Esc-ը արդեն կա ներքևում)։
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, true);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    const unlock = lockScroll();
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); unlock(); };
  }, [onClose]);
  return createPortal(
    <div ref={dialogRef} tabIndex={-1} className="fixed inset-0 z-[90] grid place-items-center bg-[rgb(8_4_10/94%)] p-[max(12px,env(safe-area-inset-top))_12px_max(12px,env(safe-area-inset-bottom))] outline-none" role="dialog" aria-modal="true" aria-label="Նկարը ամբողջ էկրանով" onClick={onClose}>
      <img className="max-h-full max-w-full object-contain" src={source} alt={alt} onError={(event) => { if (fallback && event.currentTarget.getAttribute("src") !== fallback) event.currentTarget.src = fallback; }} />
      <button className="absolute top-[max(12px,env(safe-area-inset-top))] right-3 grid size-11 cursor-pointer place-items-center rounded-full border border-white/20 bg-[rgb(17_8_22/72%)] text-white" type="button" onClick={onClose} aria-label="Փակել" autoFocus>
        <X aria-hidden="true" size={20} />
      </button>
    </div>,
    document.body,
  );
}

/**
 * A picture in a material is shown at full quality right away; the small preview fills its place
 * until the full one has loaded. A tap opens it over the whole screen.
 */
function PhotoMedia({ asset, priority }: { asset: MaterialMedia; priority: boolean }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [sourceIndex, setSourceIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [viewing, setViewing] = useState(false);
  const closeViewer = useCallback(() => setViewing(false), []);
  // A picture that finished before the page came alive (server-rendered) fires no load event.
  const imageRef = useRef<HTMLImageElement>(null);
  useEffect(() => { if (imageRef.current?.complete && imageRef.current.naturalWidth > 0) setLoaded(true); }, []);
  const first = asset.url ?? asset.thumbnailUrl;
  const originals = first ? mediaSources(first, asset.url ? asset.fallbackUrl : asset.thumbnailFallbackUrl, attempt) : [];
  // Էջում՝ փոքրացված WebP-ն (չբեռնվեց՝ բնօրինակը). ամբողջ էկրանով դիտիչը միշտ բացում է բնօրինակը։
  const sources = asset.displayUrl && attempt === 0 ? [asset.displayUrl, ...originals] : originals;
  const source = sources[Math.min(sourceIndex, sources.length - 1)];
  const original = originals[Math.min(Math.max(sourceIndex - (sources.length - originals.length), 0), originals.length - 1)];
  // Առաջին նկարը (priority) ցույց է տրվում բեռնվելուն պես. թափանցիկ սկիզբը JS-ին էր սպասում և ուշացնում LCP-ն։
  const preview = !priority && asset.url && asset.thumbnailUrl && !loaded ? asset.thumbnailUrl : null;
  const ratio = asset.width && asset.height ? `${asset.width} / ${asset.height}` : "16 / 10";

  if (!source) return <PendingMedia asset={asset} />;
  if (failed) {
    return (
      <div className="grid min-h-[180px] place-items-center rounded-card border border-dashed border-edge bg-subtle p-6 text-center text-muted">
        <span className="grid justify-items-center gap-3">
          <AlertCircle aria-hidden="true" className="text-gold" size={28} strokeWidth={1.6} />
          <span className="text-[0.75rem]">Նկարը չբեռնվեց, սակայն մյուս մեդիան շարունակում է աշխատել։</span>
          <button className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-control border border-edge bg-surface px-3 text-[0.75rem] font-bold text-gold-bright" type="button" onClick={() => { setFailed(false); setAttempt((current) => current + 1); setSourceIndex(0); }}>
            <RotateCw aria-hidden="true" size={15} /> Կրկին փորձել
          </button>
        </span>
      </div>
    );
  }

  return (
    <figure className="reveal-frame relative m-0 overflow-hidden rounded-card border border-edge bg-[rgb(18_8_22/8%)] shadow-card">
      <button className="relative block w-full cursor-zoom-in border-0 bg-transparent p-0 text-inherit" type="button" onClick={() => setViewing(true)} aria-label="Բացել նկարը ամբողջ էկրանով">
        {preview ? <img className="reveal-img absolute inset-0 size-full object-contain" src={preview} alt="" aria-hidden="true" decoding="async" /> : null}
        <img
          ref={imageRef}
          className={`relative block h-auto max-h-[74svh] w-full object-contain transition-opacity duration-300 ${preview ? "opacity-0" : "opacity-100"}`}
          src={source}
          sizes="(min-width: 960px) 430px, 92vw"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
          width={asset.width ?? 1280}
          height={asset.height ?? 800}
          style={{ aspectRatio: ratio }}
          alt={shortAlt(asset.altText)}
          onLoad={() => setLoaded(true)}
          onError={() => (sourceIndex < sources.length - 1 ? setSourceIndex(sourceIndex + 1) : setFailed(true))}
        />
      </button>
      {viewing ? <PhotoViewer source={original} fallback={originals[originals.length - 1]} alt={shortAlt(asset.altText)} onClose={closeViewer} /> : null}
    </figure>
  );
}

export function MaterialMediaItem({ asset, priority = false }: { asset: MaterialMedia; priority?: boolean }) {
  const psalmNav = useContext(PsalmNavContext);
  const { pathname } = useLocation();
  if (!asset.url) return <PendingMedia asset={asset} />;
  const ratio = asset.width && asset.height ? `${asset.width} / ${asset.height}` : "16 / 10";

  if (asset.kind === "photo") {
    return <PhotoMedia asset={asset} priority={priority} />;
  }

  if (asset.kind === "video" || asset.kind === "animation") {
    return <StreamingMedia asset={asset} kind="video" ratio={ratio} />;
  }

  if (asset.kind === "audio" || asset.kind === "voice") {
    // Telegram metadata can hold only invisible characters (soft hyphen, zero-width space).
    const psalm = /սաղմոս\S*\s*(\d{1,3})/iu.exec(asset.title ?? "")?.[1] ?? null;
    const pageNumber = /^\/psalms\/(\d+)/u.exec(pathname)?.[1] ?? psalm;
    const psalmInfo = psalm && psalmNav && pageNumber ? { number: Number(pageNumber), path: pathname, next: psalmNav.next?.number ?? null, previous: psalmNav.previous?.number ?? null } : undefined;
    const performerText = asset.performer?.trim() ?? "";
    const performer = /[\p{L}\p{N}]/u.test(performerText.replace(/[\u3164\u115F\u1160\uFFA0]/gu, "")) ? performerText : null;
    return (
      <div className="grid justify-items-center gap-4 paper-panel px-4 pt-6 pb-4 text-center shadow-card min-[560px]:px-8">
        {/* A psalm's title already names it ("Սաղմոս 3"); other audio gets a headphones mark. */}
        {psalm ? null : (
          <span className="grid size-14 place-items-center rounded-full border border-[rgb(217_181_111/35%)] bg-[rgb(217_181_111/10%)] text-gold-bright" aria-hidden="true"><Headphones size={24} strokeWidth={1.6} /></span>
        )}
        <div className={psalm && psalmNav ? "grid w-full grid-cols-[44px_1fr_44px] items-center gap-2" : "contents"}>
        {psalm && psalmNav ? <PsalmStep link={psalmNav.previous} direction="previous" /> : null}
        <div className="grid gap-1">
          <strong className="font-noto text-[1.1875rem] leading-tight font-semibold text-gold-bright">{asset.title || asset.fileName || (asset.kind === "voice" ? "Ձայնային հաղորդագրություն" : "Աուդիո")}</strong>
          {performer || durationLabel(asset.duration) ? (
            <span className="text-[0.75rem] text-muted">{[performer, durationLabel(asset.duration)].filter(Boolean).join(" · ")}</span>
          ) : null}
        </div>
        {psalm && psalmNav ? <PsalmStep link={psalmNav.next} direction="next" /> : null}
        </div>
        {asset.waveform ? <Waveform encoded={asset.waveform} /> : null}
        <div className="w-full"><StreamingMedia asset={asset} kind="audio" psalm={psalmInfo} /></div>
      </div>
    );
  }

  return (
    <a className="flex min-h-14 items-center gap-3 rounded-button border border-edge bg-subtle px-4 text-[0.8125rem] font-bold text-gold-bright no-underline" href={asset.url} download={asset.fileName ?? undefined}>
      <FileText aria-hidden="true" size={20} />
      <span>{asset.fileName || "Բեռնել ֆայլը"}</span>
    </a>
  );
}

export const MaterialMediaGallery = memo(function MaterialMediaGallery({ media }: { media: MaterialMedia[] }) {
  if (media.length === 0) return null;
  const hasUnavailable = media.some((asset) => !asset.url);
  return (
    <section className="grid gap-2.5" aria-label="Հրապարակման մեդիա">
      <div className={media.length > 1 ? "grid snap-x snap-mandatory auto-cols-[minmax(84%,1fr)] grid-flow-col gap-2.5 overflow-x-auto pb-2 min-[720px]:snap-none min-[720px]:grid-flow-row min-[720px]:grid-cols-2 min-[720px]:overflow-visible min-[720px]:pb-0" : "grid gap-2.5"}>
        {media.map((asset, index) => <div className="min-w-0 snap-center" key={asset.id}><MaterialMediaItem asset={asset} priority={index === 0} /></div>)}
      </div>
      {hasUnavailable ? (
        <p className="m-0 flex items-start gap-2 rounded-control border border-[rgb(217_181_111/18%)] bg-[rgb(217_181_111/7%)] px-3 py-2.5 text-[0.6875rem] leading-[1.55] text-muted">
          <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0 text-gold" size={15} />
          Մեդիայի մի մասը Telegram-ից առայժմ հասանելի չէ։ Ամբողջական նյութը կարող ես բացել Telegram-ում։
        </p>
      ) : null}
    </section>
  );
});
