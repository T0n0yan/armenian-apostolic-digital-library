let autoPipReady = false;

/**
 * Chrome-ը (համակարգչում և Android-ում) կարող է ինքը բացել փոքր պատուհանը, երբ մարդը
 * անցնում է մեկ այլ ներդիր կամ ծրագիր, եթե կայքը գրանցել է այս գործողությունը։
 */
export function enableAutoPip() {
  if (autoPipReady || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
  autoPipReady = true;
  try {
    navigator.mediaSession.setActionHandler("enterpictureinpicture" as MediaSessionAction, () => {
      const playing = Array.from(document.querySelectorAll("video")).find((video) => !video.paused && !video.muted);
      if (playing && document.pictureInPictureElement !== playing) void playing.requestPictureInPicture?.().catch(() => {});
    });
  } catch { /* բրաուզերը այս գործողությունը չգիտի */ }
}

// Ինչ է անում այս ֆայլը. Chrome-ին թույլ է տալիս ինքնաբերաբար բացել փոքր պատուհանը (PiP), երբ մարդը փոխում է ներդիրը։
// Կանչում է `material-media.tsx`-ը (`video-dock.ts` մուտքի միջոցով)։
