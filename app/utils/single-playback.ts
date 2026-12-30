/**
 * Միաժամանակ մեկ ձայն ամբողջ կայքում։
 *
 * - Երբ միանում է մի տեսանյութ կամ ձայնագրություն, նույն էջի մյուսները կանգնում են։
 * - Կայքը երկու ներդիրով է բացված (օր.՝ Telegram-ի հղումը ամեն անգամ նոր ներդիր է բացում)՝ մյուս
 *   ներդիրներն էլ են կանգնում (`BroadcastChannel`)։ Առաջ հինը ֆոնում շարունակում էր երգել։
 * - Էջից հանված նվագարկիչը այլևս չի կարող միանալ (ծանուցման ▶-ից, զանգից հետո և այլն). այն ոչ մի
 *   տեղ չի երևում, և մարդը չէր կարողանա կանգնեցնել։
 * - Անձայն (`muted`) տեսանյութը, օր.՝ օգնության, ոչ մեկին չի խանգարում։
 */

const CHANNEL = "library-playback";
const players = new Set<HTMLMediaElement>();
const goneListeners = new Set<(media: HTMLMediaElement) => void>();
let channel: BroadcastChannel | null = null;

/** Նվագարկիչը հեռացվել է էջից և կանգնել. նրա ֆոնի ձայնն էլ պետք է կանգնի։ */
export function onPlayerGone(listener: (media: HTMLMediaElement) => void) {
  goneListeners.add(listener);
}

// Էջից հանված տարրի իրադարձությունները document-ին չեն հասնում, դրա համար լսիչները հենց տարրի վրա են։
function onPlay(event: Event) {
  const media = event.currentTarget as HTMLMediaElement;
  if (!media.isConnected) media.pause();
}
function onPause(event: Event) {
  const media = event.currentTarget as HTMLMediaElement;
  if (media.isConnected) return;
  players.delete(media);
  goneListeners.forEach((listener) => listener(media));
}
// Անձայն միացածի ձայնը հետո բացեցին
function onVolume(event: Event) {
  const media = event.currentTarget as HTMLMediaElement;
  if (!media.paused && media.isConnected) claimPlayback(media);
}

const silent = (media: HTMLMediaElement) => media.muted || media.volume === 0;

/** Այս նվագարկիչը սկսեց նվագել. մյուսները (այս և մյուս ներդիրներում) կանգնում են։ */
export function claimPlayback(media: HTMLMediaElement) {
  if (!players.has(media)) {
    players.add(media);
    // Նույն լսիչը կրկին ավելացնելը ոչինչ չի փոխում
    media.addEventListener("play", onPlay);
    media.addEventListener("pause", onPause);
    media.addEventListener("volumechange", onVolume);
  }
  if (silent(media)) return;
  for (const other of players) if (other !== media && !other.paused && !silent(other)) other.pause();
  // Թաքնված ներդիրը ինքն իրեն մյուսներին չի կանգնեցնում (բրաուզերի ինքնաշխատ շարունակումը)
  if (document.visibilityState === "visible") announcePlayback();
}

/** Մյուս ներդիրներին. «այստեղ նվագում է»։ */
export function announcePlayback() {
  channel?.postMessage("play");
}

/** Այս ներդիրի բոլոր նվագարկիչները կանգնում են։ */
export function pauseAllPlayers() {
  for (const media of players) if (!media.paused) media.pause();
}

/** Մեկ այլ ներդիրում ձայն միացավ → `stop`։ Էջից հեռանալիս կապը փակվում է, որ «հետ»-ը արագ մնա (bfcache)։ */
export function listenOtherTabs(stop: () => void) {
  if (typeof BroadcastChannel === "undefined") return;
  const open = () => {
    if (channel) return;
    channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = stop;
  };
  open();
  window.addEventListener("pagehide", () => { channel?.close(); channel = null; });
  window.addEventListener("pageshow", open);
}

// Ինչ է անում այս ֆայլը. հսկում է, որ կայքում միաժամանակ միայն մեկ ձայն լսվի (էջում և ներդիրների միջև)։
// Կանչում է app/utils/background-playback.ts-ը։
