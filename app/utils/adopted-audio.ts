import type { Dispatch, SetStateAction } from "react";

import { mediaPlaybackStateForEvent, type MediaPlaybackState } from "./media-playback";

/**
 * Սաղմոսը ավարտվեց, և հաջորդ սաղմոսի էջը վերցրեց ներքևի գոտում արդեն նվագող ձայնագրիչը
 * (adoptDockedAudio)։ React-ի onPlaying/onPause-ը կապված են էջի սեփական <audio>-ին, ոչ թե այս մեկին,
 * ուստի կոճակը մնում էր «բեռնվում է»։ Այստեղ նույն իրադարձությունները լսվում են վերցրած ձայնագրիչից։
 * Վերադարձնում է մաքրման ֆունկցիան (useEffect-ի համար)։
 */
export function followAdoptedAudio(audio: HTMLMediaElement, setState: Dispatch<SetStateAction<MediaPlaybackState>>) {
  const on = (name: string, update: () => void) => { audio.addEventListener(name, update); return () => audio.removeEventListener(name, update); };
  const stops = [
    on("loadstart", () => setState((current) => mediaPlaybackStateForEvent(current, "load-start"))),
    on("loadedmetadata", () => setState((current) => mediaPlaybackStateForEvent(current, "metadata-ready", { paused: audio.paused }))),
    on("canplay", () => setState((current) => mediaPlaybackStateForEvent(current, "can-play", { paused: audio.paused }))),
    on("waiting", () => setState((current) => mediaPlaybackStateForEvent(current, "waiting"))),
    on("stalled", () => setState((current) => mediaPlaybackStateForEvent(current, "stalled"))),
    on("seeking", () => setState((current) => mediaPlaybackStateForEvent(current, "seeking"))),
    on("seeked", () => setState((current) => mediaPlaybackStateForEvent(current, "seeked", { paused: audio.paused }))),
    on("playing", () => setState((current) => mediaPlaybackStateForEvent(current, "playing"))),
    on("pause", () => setState((current) => mediaPlaybackStateForEvent(current, "pause", {
      seeking: audio.seeking, hasCurrentData: audio.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA,
    }))),
  ];
  // Վերցնելու պահին ձայնագրիչն արդեն նվագում է (կամ կանգնած է)՝ կոճակը անմիջապես ցույց է տալիս դա։
  setState(audio.paused ? "paused" : audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA ? "playing" : "buffering");
  return () => { for (const stop of stops) stop(); };
}

// Ինչ է անում այս ֆայլը. ներքևի գոտուց վերցրած սաղմոսի ձայնագրիչի իրադարձությունները փոխանցում է
// նվագարկչի կոճակին (նվագում է / բեռնվում է / կանգնած է)։ Կանչում է app/components/material-media.tsx-ը։
