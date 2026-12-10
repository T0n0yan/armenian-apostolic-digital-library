/**
 * Սաղմոսները իրար հետևից. սաղմոսը ավարտվում է → 3 վրկ հաշվարկ (օղակ կոճակի շուրջը) → հաջորդը։
 *
 * - Հաջորդ սաղմոսը նվագում է **նույն** `<audio>`-ը՝ փոխելով միայն ֆայլը։ Նոր նվագարկիչը iPhone-ում
 *   առանց սեղմելու չի միանում, իսկ մարդու սեղմած նվագարկիչը միանում է։ Այդպես աշխատում է նաև
 *   կողպված էկրանով և Telegram-ում։
 * - Էջում. ֆայլը փոխվում է, հետո բացվում է հաջորդ սաղմոսի էջը, որը վերցնում է նույն նվագարկիչը
 *   (`adoptDockedAudio`)։ Ներքևի գոտում. փոխվում են ֆայլը և գոտու անունը, էջը չի փոխվում։
 * - Էկրանը կողպված է կամ հավելվածը ֆոնում է՝ առանց հաշվարկի, միանգամից (ժամաչափերը կանգնում են)։
 * - Հաջորդ սաղմոսի հասցեն բերվում է նախօրոք (`/api/psalm-audio/:n`), որ ավարտվելուն պես պատրաստ լինի։
 * - Կողպված էկրանին ⏮ ⏭ կոճակներ (Media Session)։
 */

export const NEXT_PSALM_DELAY_MS = 3000;

export type PsalmAudio = { number: number; path: string; sources: string[]; next: number | null; previous: number | null };
export type PsalmCountdown = { audio: HTMLAudioElement; next: number; endsAt: number };

const cache = new Map<number, Promise<PsalmAudio | null>>();

export function psalmAudio(number: number): Promise<PsalmAudio | null> {
  let request = cache.get(number);
  if (!request) {
    request = fetch(`/api/psalm-audio/${number}`)
      .then(async (response) => (response.ok ? ((await response.json()) as PsalmAudio) : null))
      .catch(() => null)
      .then((value) => {
        // Ցանցի սխալը չի պահվում. հաջորդ անգամ նորից կփորձի։
        if (!value) cache.delete(number);
        return value;
      });
    cache.set(number, request);
  }
  return request;
}

/** Ավարտվելուց հետո կշարունակի այս ձայնագրությամբ (կամ null, եթե այն չունի)։ */
async function playable(number: number | null, step: 1 | -1): Promise<PsalmAudio | null> {
  // Ձայնագրություն չունեցող սաղմոսը բաց է թողնվում (առավելագույնը 5 հատ)։
  for (let tries = 0; number !== null && tries < 6; tries += 1) {
    const info = await psalmAudio(number);
    if (!info) return null;
    if (info.sources.length > 0) return info;
    number = step === 1 ? info.next : info.previous;
  }
  return null;
}

// ---- Հաշվարկ (UI-ը բաժանորդագրվում է) ----

let countdown: PsalmCountdown | null = null;
let timer: number | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function subscribePsalmCountdown(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export const getPsalmCountdown = () => countdown;

export function cancelPsalmCountdown() {
  window.clearTimeout(timer);
  timer = undefined;
  if (!countdown) return;
  countdown = null;
  emit();
}

// ---- Անցում հաջորդին ----

/** Հաջորդ սաղմոսը սկսեց նվագել. էջը (material-media) բացում է նրա էջը, գոտին փոխում է անունը։ */
type AdvanceListener = (audio: HTMLAudioElement, info: PsalmAudio) => void;
const advanceListeners = new Set<AdvanceListener>();
export function onPsalmAdvance(listener: AdvanceListener) {
  advanceListeners.add(listener);
  return () => { advanceListeners.delete(listener); };
}

export const psalmTitle = (number: number) => `Սաղմոս ${number}`;

function label(audio: HTMLAudioElement, info: PsalmAudio) {
  audio.dataset.psalm = String(info.number);
  audio.dataset.psalmPath = info.path;
  audio.dataset.psalmNext = info.next === null ? "" : String(info.next);
  audio.dataset.psalmPrevious = info.previous === null ? "" : String(info.previous);
  audio.setAttribute("aria-label", psalmTitle(info.number));
}

/** Նույն նվագարկիչով միացնում է այս սաղմոսը (առաջին հասցեն չբեռնվեց՝ հաջորդը)։ */
function playIn(audio: HTMLAudioElement, info: PsalmAudio) {
  label(audio, info);
  let index = 0;
  const onError = () => {
    index += 1;
    if (index >= info.sources.length) { audio.removeEventListener("error", onError); return; }
    audio.src = info.sources[index];
    void audio.play().catch(() => {});
  };
  audio.addEventListener("error", onError);
  audio.addEventListener("playing", () => audio.removeEventListener("error", onError), { once: true });
  audio.src = info.sources[0];
  void audio.play().catch(() => {});
  advanceListeners.forEach((listener) => listener(audio, info));
  prefetchNext(audio);
}

/** Անցնում է հաջորդին (step 1) կամ նախորդին (-1) հենց հիմա։ */
export async function stepPsalm(audio: HTMLAudioElement, step: 1 | -1) {
  cancelPsalmCountdown();
  const raw = step === 1 ? audio.dataset.psalmNext : audio.dataset.psalmPrevious;
  const info = await playable(raw ? Number(raw) : null, step);
  if (!info || !audio.isConnected) return false;
  playIn(audio, info);
  return true;
}

function prefetchNext(audio: HTMLAudioElement) {
  const next = audio.dataset.psalmNext;
  if (next) void psalmAudio(Number(next));
}

function onEnded(event: Event) {
  const audio = event.currentTarget as HTMLAudioElement;
  const raw = audio.dataset.psalmNext;
  if (!raw) return;
  const next = Number(raw);
  // Ֆոնում ժամաչափը կարող է կանգնել, իսկ ձայնի դադարից հետո iPhone-ը կասեցնում է էջը՝ միանգամից։
  if (document.visibilityState === "hidden") { void stepPsalm(audio, 1); return; }
  cancelPsalmCountdown();
  countdown = { audio, next, endsAt: Date.now() + NEXT_PSALM_DELAY_MS };
  emit();
  timer = window.setTimeout(() => {
    timer = undefined;
    if (countdown?.audio !== audio) return;
    if (!audio.isConnected || !audio.paused) { cancelPsalmCountdown(); return; }
    void stepPsalm(audio, 1);
  }, NEXT_PSALM_DELAY_MS);
}

const watched = new WeakSet<HTMLAudioElement>();
let mediaKeysBound = false;
let current: HTMLAudioElement | null = null;

function bindMediaKeys() {
  if (mediaKeysBound || !("mediaSession" in navigator)) return;
  mediaKeysBound = true;
  const set = (action: MediaSessionAction, step: 1 | -1) => {
    try {
      navigator.mediaSession.setActionHandler(action, () => {
        if (current?.isConnected && current.dataset.psalm) void stepPsalm(current, step);
      });
    } catch { /* բրաուզերը չգիտի */ }
  };
  set("nexttrack", 1);
  set("previoustrack", -1);
}

/**
 * Սաղմոսի նվագարկիչին միացնում է շղթան. կանչվում է սաղմոսի էջում (ամեն անգամ՝ անվտանգ)։
 * `next`/`previous`-ը էջի տվյալներից են, իսկ հաջորդների համար բերվում են API-ից։
 */
export function watchPsalmAudio(audio: HTMLAudioElement, details: { number: number; path: string; next: number | null; previous: number | null }) {
  if (!audio.dataset.psalm) {
    audio.dataset.psalm = String(details.number);
    audio.dataset.psalmPath = details.path;
    audio.dataset.psalmNext = details.next === null ? "" : String(details.next);
    audio.dataset.psalmPrevious = details.previous === null ? "" : String(details.previous);
  }
  if (watched.has(audio)) return;
  watched.add(audio);
  audio.addEventListener("ended", onEnded);
  // Նորից միացնելը (նույն սաղմոսը) չեղարկում է հաշվարկը։
  audio.addEventListener("play", () => {
    if (countdown?.audio === audio) cancelPsalmCountdown();
    current = audio;
    bindMediaKeys();
    prefetchNext(audio);
  });
}
