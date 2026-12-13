/** Անկյան պատուհանի կոճակները (10 վրկ հետ/առաջ, նվագել/կանգնեցնել) և նշանները (SVG)։ */

const svg = (body: string) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON_PLAY = svg('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>');
const ICON_PAUSE = svg('<path d="M8 5v14M16 5v14"/>');
const ICON_BACK = svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>');
const ICON_FORWARD = svg('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>');
// Տեսանյութի էջը բացելու նշան (↖↘)։
export const ICON_OPEN = svg('<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>');

/** Անկյան պատուհանի կոճակներ՝ 10 վրկ հետ, նվագել/կանգնեցնել, 10 վրկ առաջ։ */
export function dockControls(video: HTMLVideoElement) {
  const bar = document.createElement("div");
  bar.className = "video-dock-controls";
  const button = (label: string, icon: string, action: () => void) => {
    const node = document.createElement("button");
    node.type = "button";
    node.setAttribute("aria-label", label);
    node.innerHTML = icon;
    node.addEventListener("click", (event) => { event.stopPropagation(); action(); });
    bar.appendChild(node);
    return node;
  };
  const seek = (delta: number) => {
    const end = Number.isFinite(video.duration) ? video.duration - 0.5 : Infinity;
    video.currentTime = Math.max(0, Math.min(video.currentTime + delta, end));
  };
  button("10 վայրկյան հետ", ICON_BACK + "<small>10</small>", () => seek(-10));
  const toggle = button("Կանգնեցնել", ICON_PAUSE, () => { if (video.paused) void video.play().catch(() => {}); else video.pause(); });
  button("10 վայրկյան առաջ", ICON_FORWARD + "<small>10</small>", () => seek(10));
  const progress = document.createElement("span");
  progress.className = "video-dock-progress";
  progress.setAttribute("aria-hidden", "true");
  bar.appendChild(progress);
  const sync = () => {
    toggle.innerHTML = video.paused ? ICON_PLAY : ICON_PAUSE;
    toggle.setAttribute("aria-label", video.paused ? "Նվագել" : "Կանգնեցնել");
  };
  const tick = () => {
    const ratio = Number.isFinite(video.duration) && video.duration > 0 ? video.currentTime / video.duration : 0;
    progress.style.setProperty("--progress", String(ratio));
  };
  sync();
  tick();
  video.addEventListener("play", sync);
  video.addEventListener("pause", sync);
  video.addEventListener("timeupdate", tick);
  return {
    bar,
    cleanup: () => {
      video.removeEventListener("play", sync);
      video.removeEventListener("pause", sync);
      video.removeEventListener("timeupdate", tick);
    },
  };
}

// Ինչ է անում այս ֆայլը. ստեղծում է անկյան նվագարկիչի կոճակների շերտը և առաջընթացի գիծը։
// Կանչում է `dock.ts`-ի `dockVideo`-ն (`dockControls`, `ICON_OPEN`)։
