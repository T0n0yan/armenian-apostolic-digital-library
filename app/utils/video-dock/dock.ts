/** Անկյան նվագարկիչը (dock). տեսանյութը տեղափոխել, փակել, նույն տեսանյութը վերադարձնել էջին։ */

import { dockControls, ICON_OPEN } from "./controls";
import { makeInteractive } from "./gestures";
import { applyLayout, readLayout } from "./layout";

type WebkitVideo = HTMLVideoElement & {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitSetPresentationMode?: (mode: string) => void;
  webkitPresentationMode?: string;
};

type MovableParent = HTMLElement & { moveBefore?: (node: Node, child: Node | null) => void };

export function isInPip(video: HTMLVideoElement) {
  return document.pictureInPictureElement === video || (video as WebkitVideo).webkitPresentationMode === "picture-in-picture";
}

let docked: { video: HTMLVideoElement; box: HTMLElement; href: string; cleanup: () => void } | null = null;

/** Էջում նվագող տեսանյութի քարտը (օր.՝ բաժնի ցանկում) նշվում է, իսկ նոր էջ գալիս՝ ոլորվում է դրան։ */
export function markDockedCard(scroll = false) {
  if (typeof document === "undefined") return false;
  document.querySelectorAll("[data-video-playing]").forEach((node) => node.removeAttribute("data-video-playing"));
  if (!docked) return false;
  const href = docked.href;
  const link = Array.from(document.querySelectorAll<HTMLAnchorElement>("main a[href]"))
    .find((anchor) => (anchor.getAttribute("href") ?? "").split(/[?#]/)[0] === href);
  const card = link?.closest("li") ?? link;
  if (!card) return false;
  card.setAttribute("data-video-playing", "");
  if (!scroll) return true;
  const rect = card.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > window.innerHeight) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  }
  return true;
}

function closeDock() {
  if (!docked) return;
  const { video, box, cleanup } = docked;
  docked = null;
  cleanup();
  video.pause();
  if (document.pictureInPictureElement === video) void document.exitPictureInPicture().catch(() => {});
  box.remove();
  markDockedCard();
}

/** Տեսանյութը մնում է նույնը. տեղափոխելիս նվագումը և PiP-ը չեն ընդհատվում (`moveBefore`, որտեղ կա)։ */
function moveInto(parent: MovableParent, video: HTMLVideoElement) {
  if (typeof parent.moveBefore === "function") {
    try { parent.moveBefore(video, null); return; } catch { /* հին բրաուզեր՝ սովորական տեղափոխում */ }
  }
  parent.appendChild(video);
}

/**
 * Կանչվում է նվագարկիչի էջից հեռանալիս։ Եթե տեսանյութը նվագում է կամ PiP-ում է,
 * այն տեղափոխվում է անկյան փոքր նվագարկիչ և շարունակում է։ Վերադարձնում է՝ տեղափոխվե՞ց թե ոչ։
 * `href`-ը տեսանյութի էջն է. պատուհանին սեղմելիս այնտեղ է տանում։
 */
export function dockVideo(video: HTMLVideoElement, label: string, href: string) {
  if (typeof document === "undefined" || !video.isConnected) return false;
  if (video.paused && !isInPip(video)) return false;
  closeDock();

  const box = document.createElement("div") as MovableParent;
  box.className = "video-dock";
  box.setAttribute("role", "region");
  box.setAttribute("aria-label", "Նվագող տեսանյութ");
  const surface = document.createElement("button");
  surface.type = "button";
  surface.className = "video-dock-surface";
  surface.setAttribute("aria-label", `Բացել տեսանյութի էջը՝ ${label}`);
  const close = document.createElement("button");
  close.type = "button";
  close.className = "video-dock-close";
  close.setAttribute("aria-label", "Փակել տեսանյութը");
  close.textContent = "×";
  const expand = document.createElement("button");
  expand.type = "button";
  expand.className = "video-dock-open";
  expand.setAttribute("aria-label", "Բացել տեսանյութի էջը");
  expand.innerHTML = ICON_OPEN;
  const controls = dockControls(video);
  // Անկյունների նշանները՝ որտեղից կարելի է քաշել և փոխել չափը։
  const corners = ["tl", "tr", "bl", "br"].map((corner) => {
    const mark = document.createElement("span");
    mark.className = "video-dock-corner";
    mark.dataset.corner = corner;
    mark.setAttribute("aria-hidden", "true");
    return mark;
  });
  for (const node of [surface, ...corners, close, expand, controls.bar]) box.appendChild(node);
  document.body.appendChild(box);
  moveInto(box, video);
  video.removeAttribute("style");
  video.className = "video-dock-video";
  video.setAttribute("aria-label", label);
  // Անկյունում բրաուզերի կոճակները չեն, որ սեղմելը և քաշելը աշխատեն։
  video.controls = false;
  const saved = readLayout();
  if (saved) applyLayout(box, saved);

  const open = () => {
    window.dispatchEvent(new CustomEvent("library:navigate", { detail: href }));
  };
  // Կոճակները երևում են սեղմելիս կամ քաշելիս և 3 վրկ հետո թաքնվում են։
  let hideTimer = 0;
  const ui = {
    visible: () => box.hasAttribute("data-ui"),
    show: () => {
      box.setAttribute("data-ui", "");
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => box.removeAttribute("data-ui"), 3000);
    },
  };
  ui.show();
  for (const node of [close, expand, ...Array.from(controls.bar.querySelectorAll("button"))]) {
    node.addEventListener("pointerdown", (event) => { event.stopPropagation(); ui.show(); });
  }
  expand.addEventListener("click", open);
  const stopInteract = makeInteractive(box, surface, ui, open);
  surface.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } });

  // Բրաուզերի փոքր պատուհանում լինելիս անկյան պատուհանը թաքնված է (միայն մեկ պատուհան)։
  const syncPip = () => {
    if (isInPip(video)) { box.dataset.pip = ""; return; }
    delete box.dataset.pip;
    if (video.paused || video.ended) closeDock();
  };
  syncPip();
  const onEnded = () => { if (!isInPip(video)) closeDock(); };
  // Մեկ այլ ձայնագրություն կամ տեսանյութ միացնելիս dock-ինը կանգնում է։
  const onOtherPlay = (event: Event) => { if (event.target !== video && event.target instanceof HTMLMediaElement) video.pause(); };
  close.addEventListener("click", closeDock);
  video.addEventListener("ended", onEnded);
  video.addEventListener("enterpictureinpicture", syncPip);
  video.addEventListener("leavepictureinpicture", syncPip);
  video.addEventListener("webkitpresentationmodechanged", syncPip);
  document.addEventListener("play", onOtherPlay, true);
  docked = {
    video,
    box,
    href,
    cleanup: () => {
      stopInteract();
      window.clearTimeout(hideTimer);
      controls.cleanup();
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("enterpictureinpicture", syncPip);
      video.removeEventListener("leavepictureinpicture", syncPip);
      video.removeEventListener("webkitpresentationmodechanged", syncPip);
      document.removeEventListener("play", onOtherPlay, true);
    },
  };
  return true;
}

/**
 * Տեսանյութի էջ բացելիս. նույն տեսանյութն է՝ փակում է dock-ը և ասում, որտեղից շարունակել,
 * ուրիշն է՝ dock-ը պարզապես փակվում է (միաժամանակ երկու քարոզ չի լինում)։
 */
export function takeDockedVideo(urls: string[]) {
  if (!docked) return null;
  const { video } = docked;
  const source = video.currentSrc || video.src;
  const same = urls.some((url) => url && (source === url || source === new URL(url, location.href).href));
  if (!same) { closeDock(); return null; }
  const position = { time: video.currentTime, play: !video.paused };
  closeDock();
  return position;
}

// Ինչ է անում այս ֆայլը. էջից հեռանալիս նվագող տեսանյութը տեղափոխում է անկյան փոքր նվագարկիչ, փակում այն,
// նշում ցանկի քարտը և նույն տեսանյութի էջում տալիս շարունակելու տեղը։ Կանչում են `video-dock.ts` մուտքի միջոցով
// `material-media.tsx`-ը, `root.tsx`-ը և `background-playback.ts`-ը։
