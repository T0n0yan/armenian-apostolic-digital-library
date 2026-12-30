/**
 * Ձայնը չի կանգնում, երբ մարդը դուրս է գալիս բրաուզերից (այլ ծրագիր, էկրանի կողպում)։
 *
 * - Հեռախոսի բրաուզերները (Android Chrome, iPhone Safari) ֆոնում կանգնեցնում են `<video>`-ը, բայց ոչ
 *   `<audio>`-ը. ուստի էջը թաքնվելիս տեսանյութի ձայնը անմիջապես շարունակում է նախօրոք պատրաստված
 *   `<audio>`-ով (մի պահ միասին են նվագում, դադար չկա), իսկ վերադառնալիս տեսանյութը շարունակում է
 *   ձայնի տեղից։ iPhone-ում այդ `<audio>`-ը «բացվում» է մարդու սեղմումով (Safari-ի կանոն)։
 * - Եթե բրաուզերը ինքը կանգնեցրեց ձայնագրությունը թաքնվելու պահին, այն մեկ անգամ նորից միանում է։
 * - Media Session. հեռախոսի ծանուցումում և կողպված էկրանին՝ անուն, նկար, ▶/❚❚, 10 վրկ հետ/առաջ։
 * - Միաժամանակ մեկ ձայն՝ նույն էջում և կայքի բոլոր ներդիրներում (`single-playback.ts`)։
 * - Telegram-ի ներսում (Mini App) Telegram-ը ինքն է կանգնեցնում ամեն ինչ. այնտեղ սա չի օգնի։
 */

import { cancelPsalmCountdown } from "./psalm-chain";
import { announcePlayback, claimPlayback, listenOtherTabs, onPlayerGone, pauseAllPlayers } from "./single-playback";
import { isInPip } from "./video-dock";

let installed = false;
let active: HTMLMediaElement | null = null;
let handoff: { video: HTMLVideoElement; audio: HTMLAudioElement } | null = null;
let hiddenAt = 0;
let userPaused = false;
/** Էջը դեռ երևում էր, երբ տեսանյութը կանգնեց (Android Chrome-ը երբեմն կանգնեցնում է թաքնվելուց մի պահ առաջ)։ */
let visiblePause: { media: HTMLMediaElement; at: number } | null = null;
/** Բոլոր ֆոնի ձայները, որ ոչ մեկը «կորած» չմնա և տեսանյութի հետ միասին չնվագի։ */
const allSpares = new Set<HTMLAudioElement>();
/** Վերադառնալիս տեսանյութը սկսում է, ձայնը դեռ նվագում է մինչև պատկերը գնա (դադար չլինի)։ */
let finishing: HTMLAudioElement | null = null;
/**
 * Android. Chrome-ը թաքնված էջում ՆՈՐ ձայն չի թողնում սկսել (play()-ը սպասում է, մինչև էջը նորից երևա),
 * դրա համար թաքնվելու պահին սկսած ֆոնի ձայնը լռում էր, և տեսանյութը «կանգնում» էր (տիրոջ վիդեոն,
 * 2026-12-03)։ Հիմա ձայնը սկսում է տեսանյութի հետ միասին՝ լուռ (volume 0) և համաժամ, իսկ թաքնվելիս
 * միայն բարձրանում է. նոր play() պետք չէ։ Գինը. տեսանյութը նվագելիս նրա ձայնը բեռնվում է նաև առանձին։
 */
let shadow: { video: HTMLVideoElement; audio: HTMLAudioElement } | null = null;

const RESUME_WINDOW_MS = 2000;
const EARLY_PAUSE_MS = 700;

/** Ֆոնի ձայները, բացի `keep`-ից, կանգնում են (էջի տեսանյութը կամ ձայնագրությունը արդեն նվագում է)։ */
function silenceSpares(keep: HTMLAudioElement | null = null) {
  for (const audio of allSpares) if (audio !== keep && !audio.paused) audio.pause();
}

function title(media: HTMLMediaElement) {
  return media.getAttribute("aria-label") || document.title || "Apostolic.am";
}

function setSession(media: HTMLMediaElement) {
  if (!("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
  const image = document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: title(media),
      artist: "Apostolic.am",
      artwork: image ? [{ src: image, sizes: "1200x630", type: "image/jpeg" }] : [],
    });
  } catch { /* հին բրաուզեր */ }
}

/** Նվագարկիչը հեռացվեց էջից. նրա ֆոնի ձայնը կանգնում է, և ծանուցման ▶-ը այլևս այն չի միացնում։ */
function releasePlayer(media: HTMLMediaElement) {
  if (active === media) active = null;
  if (handoff?.video === media) { handoff.audio.pause(); handoff = null; }
  if (shadow?.video === media) { shadow.audio.pause(); shadow = null; }
}

/** Մեկ այլ ներդիրում միացրին. այստեղ կանգնում է ամեն ինչ, տեսանյութը մնում է լսված տեղում։ */
function stopForOtherTab() {
  userPaused = true;
  finishing = null;
  shadow = null;
  if (handoff) {
    const { video, audio } = handoff;
    handoff = null;
    if (audio.currentTime > 0) video.currentTime = audio.currentTime;
  }
  silenceSpares();
  pauseAllPlayers();
  cancelPsalmCountdown();
}

/** Հիմա լսվողը՝ ֆոնի ձայնը (եթե կա) կամ էջի նվագարկիչը։ */
function current() {
  return handoff?.audio ?? active;
}

function bindActions() {
  if (!("mediaSession" in navigator)) return;
  const set = (action: MediaSessionAction, handler: MediaSessionActionHandler) => {
    try { navigator.mediaSession.setActionHandler(action, handler); } catch { /* բրաուզերը չգիտի */ }
  };
  const seek = (delta: number) => {
    const media = current();
    if (!media) return;
    const end = Number.isFinite(media.duration) ? media.duration - 0.5 : Infinity;
    media.currentTime = Math.max(0, Math.min(media.currentTime + delta, end));
  };
  set("play", () => {
    const media = current();
    if (!media) return;
    userPaused = false;
    announcePlayback();
    void media.play().catch(() => {});
  });
  set("pause", () => { userPaused = true; current()?.pause(); });
  set("seekbackward", (details) => seek(-(details.seekOffset ?? 10)));
  set("seekforward", (details) => seek(details.seekOffset ?? 10));
}

// Հեռախոս (Android, iPhone/iPad). համակարգչում ֆոնում տեսանյութը չի կանգնում, այնտեղ ոչինչ չենք անում։
function isIOS() {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

function isAndroid() {
  return /Android/i.test(navigator.userAgent);
}

/** Լուռ ուղեկից ձայնը սկսում է տեսանյութի հետ (միայն Android, էջը երևում է)։ */
function startShadow(video: HTMLVideoElement) {
  if (!isAndroid() || isInPip(video)) return;
  const spare = spareFor(video);
  if (!spare) return;
  const { audio } = spare;
  audio.preload = "auto";
  audio.volume = 0;
  audio.playbackRate = video.playbackRate;
  audio.setAttribute("aria-label", title(video));
  if (Math.abs(audio.currentTime - video.currentTime) > 0.3) audio.currentTime = video.currentTime;
  shadow = { video, audio };
  void audio.play().catch(() => { if (shadow?.audio === audio) shadow = null; });
}

function isMobile() {
  return /Android/i.test(navigator.userAgent) || isIOS();
}

/**
 * Ֆոնի ձայնը պատրաստվում է նախօրոք (նույն հասցեն, Chrome-ը օգտագործում է արդեն բեռնվածը),
 * որ անցնելիս դադար չլինի։ iPhone-ում այն պետք է «բացել» մարդու սեղմումով, այլապես
 * Safari-ն ֆոնում չի թողնի միացնել. `play()` + անմիջապես `pause()` նույն սեղմման մեջ՝ ձայն չի լսվում։
 */
const spares = new WeakMap<HTMLVideoElement, { audio: HTMLAudioElement; unlocked: boolean }>();

function spareFor(video: HTMLVideoElement) {
  const source = video.currentSrc || video.src;
  if (!source) return null;
  let spare = spares.get(video);
  if (spare && spare.audio.src !== new URL(source, location.href).href) spare = undefined;
  if (!spare) {
    // Էջից անջատված էլեմենտ. էջի «մեկ այլ ձայն միացավ» լսիչները այն չեն տեսնում։
    const audio = new Audio();
    // Մինչև տեսանյութը չնվագի՝ միայն տևողությունը (ավելորդ ինտերնետ չծախսել)։
    audio.preload = video.paused ? "metadata" : "auto";
    audio.src = source;
    spare = { audio, unlocked: false };
    spares.set(video, spare);
    allSpares.add(audio);
  }
  return spare;
}

function unlockSpares() {
  for (const video of document.querySelectorAll("video")) {
    const spare = spareFor(video);
    if (!spare || spare.unlocked) continue;
    spare.unlocked = true;
    const attempt = spare.audio.play();
    spare.audio.pause();
    void attempt?.catch(() => { spare.unlocked = false; });
  }
}

/**
 * Տեսանյութի ձայնը շարունակում է `<audio>`-ով։ Ձայնը սկսում է նախքան տեսանյութը կանգնի
 * (մի պահ միասին են), որ լռություն չլինի։
 */
function startHandoff(video: HTMLVideoElement) {
  if (handoff || isInPip(video)) return;
  const spare = spareFor(video);
  if (!spare) return;
  const { audio } = spare;
  audio.volume = video.volume;
  audio.muted = video.muted;
  audio.setAttribute("aria-label", title(video));
  handoff = { video, audio };
  const begin = () => {
    if (handoff?.audio !== audio) return;
    audio.currentTime = video.currentTime;
    audio.addEventListener("playing", () => {
      if (handoff?.audio !== audio) return;
      // Միասին նվագելու պահին տեղերը համընկնում են։
      if (!video.paused) { audio.currentTime = video.currentTime; video.pause(); }
      setSession(audio);
    }, { once: true });
    void audio.play().catch(() => {
      // Բրաուզերը թույլ չտվեց. տեսանյութը մնում է, ինչպես կար։
      if (handoff?.audio === audio) handoff = null;
    });
  };
  if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) begin();
  else audio.addEventListener("loadedmetadata", begin, { once: true });
}

/** Էջը նորից երևաց. տեսանյութը շարունակում է ձայնի տեղից, ձայնը կանգնում է, երբ պատկերը արդեն գնում է։ */
function finishHandoff() {
  if (!handoff) return;
  const { video, audio } = handoff;
  handoff = null;
  const playing = !audio.paused && !audio.ended;
  if (!video.isConnected) { audio.pause(); return; }
  if (audio.currentTime > 0) video.currentTime = audio.currentTime;
  if (!playing) { audio.pause(); setSession(video); return; }
  const stop = () => {
    if (finishing === audio) finishing = null;
    if (handoff) return;
    // Ձայնը արդեն կանգնել է (մարդը դադար տվեց)՝ տեսանյութի տեղը չփոխել
    if (!audio.paused) video.currentTime = audio.currentTime;
    // Android-ում ձայնը չի կանգնում, այլ լռում է և մնում ուղեկից (հաջորդ դուրս գալու համար)
    if (isAndroid() && !video.paused) { audio.volume = 0; shadow = { video, audio }; } else audio.pause();
  };
  finishing = audio;
  // Ապահովության համար. եթե տեսանյութի «playing»-ը չեկավ, 1,5 վրկ հետո ձայնը այլևս պաշտպանված չէ
  window.setTimeout(() => { if (finishing === audio) finishing = null; }, 1500);
  // Android Chrome-ը վերադառնալիս ինքն է շարունակում իր կանգնեցրած տեսանյութը (թողած տեղից).
  // այդ դեպքում «playing»-ը արդեն եղել է, և առաջ ֆոնի ձայնը շարունակում էր տեսանյութի հետ միասին։
  if (!video.paused) { stop(); setSession(video); return; }
  video.addEventListener("playing", stop, { once: true });
  void video.play().then(() => setSession(video)).catch(() => {
    video.removeEventListener("playing", stop);
    // Մինչ այդ նորից դուրս եկան. ձայնը արդեն կրկին ֆոնի ձայն է
    if (handoff?.audio === audio) return;
    // Տեսանյութը չմիացավ. ձայնն էլ է կանգնում. առաջ կանգնած տեսանյութի հետևում ձայնը շարունակում էր։
    // ▶-ը կշարունակի լսված տեղից։
    if (finishing === audio) finishing = null;
    if (!audio.paused && video.paused) video.currentTime = audio.currentTime;
    audio.pause();
  });
}

export function installBackgroundPlayback() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  bindActions();
  onPlayerGone(releasePlayer);
  listenOtherTabs(stopForOtherTab);

  document.addEventListener("play", (event) => {
    if (!(event.target instanceof HTMLMediaElement)) return;
    // Էջում ինչ-որ բան սկսեց նվագել. ֆոնի ձայնը (եթե դեռ նվագում է) այլևս պետք չէ
    if (document.visibilityState === "visible") {
      if (handoff && handoff.video === event.target) finishHandoff();
      else if (handoff) { handoff.audio.pause(); handoff = null; }
      silenceSpares(finishing ?? (shadow?.video === event.target ? shadow.audio : null));
    }
    active = event.target;
    userPaused = false;
    claimPlayback(event.target);
    setSession(event.target);
    if (event.target instanceof HTMLVideoElement && isMobile()) {
      const spare = spareFor(event.target);
      if (spare) spare.audio.preload = "auto";
      // Վերադառնալիս ձայնը դեռ լսվում է (finishing). լռելու է և ուղեկից դառնալու stop()-ում
      if (document.visibilityState === "visible" && finishing !== spare?.audio) startShadow(event.target);
    }
  }, true);

  // Պահակ. էջը երևում է, և տեսանյութը իրոք նվագում է (timeupdate) → ֆոնի ոչ մի ձայն չպետք է նվագի։
  // Ինչ ճանապարհով էլ ձայնը մնացած լինի (ծանուցումից ▶, Chrome-ի ինքնուրույն շարունակում),
  // երկու ձայն միասին այլևս չի լինում։
  document.addEventListener("timeupdate", (event) => {
    const video = event.target;
    if (!(video instanceof HTMLVideoElement) || video.paused || document.visibilityState !== "visible") return;
    for (const audio of allSpares) {
      if (audio.paused || audio === finishing) continue;
      if (shadow?.audio === audio && shadow.video === video) {
        // Ուղեկիցը լուռ է և համաժամ (շեղումը՝ ուղղվում է)
        audio.volume = 0;
        if (audio.playbackRate !== video.playbackRate) audio.playbackRate = video.playbackRate;
        if (Math.abs(audio.currentTime - video.currentTime) > 0.35) audio.currentTime = video.currentTime;
        continue;
      }
      audio.pause();
      if (handoff?.audio === audio) handoff = null;
    }
  }, true);

  // Էջ վերադառնալիս ֆոնի ձայնը նվագում է, իսկ տեսանյութը՝ ոչ. ձայնը շարունակում է (finishHandoff),
  // իսկ եթե այդ ձայնը արդեն կապ չունի էջի որևէ տեսանյութի հետ՝ կանգնում է։
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    window.setTimeout(() => {
      for (const audio of allSpares) if (!audio.paused && audio !== handoff?.audio && audio !== finishing && audio !== shadow?.audio) audio.pause();
    }, 1600);
  });

  // iPhone. ֆոնի ձայնը «բացվում» է մարդու ցանկացած սեղմումով, քանի դեռ էջում տեսանյութ կա։
  if (isIOS()) {
    document.addEventListener("touchend", unlockSpares, { capture: true, passive: true });
    document.addEventListener("click", unlockSpares, true);
  }

  document.addEventListener("pause", (event) => {
    const media = event.target;
    if (!(media instanceof HTMLMediaElement) || media !== active || handoff?.video === media) return;
    // Բրաուզերը կանգնեցրեց հենց թաքնվելու պահին (ոչ թե մարդը). մեկ անգամ նորից միացնել։
    const browserPause = document.visibilityState === "hidden" && !userPaused && !media.ended
      && Date.now() - hiddenAt < RESUME_WINDOW_MS;
    if (document.visibilityState === "visible") {
      // Մարդը կանգնեցրեց էջի նվագարկիչը. ֆոնի ոչ մի ձայն չպետք է շարունակի
      finishing = null;
      // Ուղեկիցը կանգնում է մի պահ հետո. Android-ը երբեմն կանգնեցնում է տեսանյութը թաքնվելուց
      // մի պահ ԱՌԱՋ, և այդ դեպքում ուղեկիցը պետք է դեռ նվագի, որ ձայնը շարունակվի ֆոնում
      silenceSpares(shadow?.video === media ? shadow.audio : null);
      if (shadow?.video === media) {
        const companion = shadow;
        window.setTimeout(() => {
          if (document.visibilityState === "visible" && companion.video.paused && shadow === companion) { companion.audio.pause(); shadow = null; }
        }, EARLY_PAUSE_MS + 100);
      }
      if (!userPaused && !media.ended) visiblePause = { media, at: Date.now() };
    }
    if (!browserPause) return;
    if (media instanceof HTMLVideoElement) startHandoff(media);
    else void media.play().catch(() => {});
  }, true);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "hidden") { finishHandoff(); return; }
    hiddenAt = Date.now();
    // Հեռախոսում ձայնը միանում է անմիջապես, նախքան բրաուզերը կանգնեցնի տեսանյութը։
    // Համակարգչում ֆոնում տեսանյութը չի կանգնում, այնտեղ ոչինչ չի փոխվում։
    const media = active;
    // Կանգնեց թաքնվելուց մի պահ առաջ (բրաուզերը, ոչ թե մարդը)՝ ձայնը նույնպես շարունակում է
    const earlyPause = !!media && visiblePause?.media === media && Date.now() - visiblePause.at < EARLY_PAUSE_MS;
    visiblePause = null;
    if (!(isMobile() && media instanceof HTMLVideoElement && (!media.paused || earlyPause) && !media.ended && media.isConnected)) return;
    // Android. լուռ ուղեկիցը արդեն նվագում է՝ միայն ձայնը բարձրացնել (նոր play() պետք չէ)
    if (shadow && shadow.video === media && !shadow.audio.paused && !isInPip(media)) {
      const { audio } = shadow;
      shadow = null;
      handoff = { video: media, audio };
      audio.muted = media.muted;
      audio.volume = media.volume;
      if (!media.paused) media.pause();
      setSession(audio);
      return;
    }
    startHandoff(media);
  });
}
