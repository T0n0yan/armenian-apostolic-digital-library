import assert from "node:assert/strict";
import test from "node:test";

/** Նվագարկիչի պարզ փոխարինող. միայն այն, ինչ պետք է single-playback.ts-ին։ */
class FakeMedia extends EventTarget {
  paused = true;
  muted = false;
  volume = 1;
  isConnected = true;
  play() { this.paused = false; this.dispatchEvent(new Event("play")); }
  pause() { if (this.paused) return; this.paused = true; this.dispatchEvent(new Event("pause")); }
}
const media = () => new FakeMedia() as unknown as HTMLMediaElement & FakeMedia;

const page = { visibilityState: "visible" };
Object.assign(globalThis, { document: page, window: new EventTarget() });
const { announcePlayback, claimPlayback, listenOtherTabs, onPlayerGone, pauseAllPlayers } = await import("../app/utils/single-playback");

const start = (item: HTMLMediaElement & FakeMedia) => { item.play(); claimPlayback(item); };

test("նոր ձայնը կանգնեցնում է նախորդին, անձայն տեսանյութը՝ ոչ", () => {
  const first = media(), second = media(), help = media();
  start(first);
  help.muted = true;
  start(help);
  assert.equal(first.paused, false);
  start(second);
  assert.equal(first.paused, true);
  assert.equal(second.paused, false);
  help.muted = false;
  help.dispatchEvent(new Event("volumechange"));
  assert.equal(second.paused, true, "ձայնը բացելիս մյուսը կանգնում է");
  pauseAllPlayers();
  assert.equal(help.paused, true);
});

test("էջից հանված նվագարկիչը այլևս չի միանում, և նրա մասին հայտնվում է", () => {
  const gone: unknown[] = [];
  onPlayerGone((item) => gone.push(item));
  const video = media();
  start(video);
  video.isConnected = false;
  video.pause();
  assert.deepEqual(gone, [video]);
  video.play();
  assert.equal(video.paused, true);
});

test("մյուս ներդիրը լսում է միայն տեսանելի ներդիրի միացնելը", async () => {
  const other = new BroadcastChannel("library-playback");
  let heard = 0;
  other.onmessage = () => { heard += 1; };
  let stopped = 0;
  listenOtherTabs(() => { stopped += 1; });
  const settle = () => new Promise((resolve) => setTimeout(resolve, 30));
  page.visibilityState = "hidden";
  start(media());
  await settle();
  assert.equal(heard, 0);
  page.visibilityState = "visible";
  start(media());
  announcePlayback();
  await settle();
  assert.equal(heard, 2);
  assert.equal(stopped, 0, "ներդիրը իրեն չի կանգնեցնում");
  other.postMessage("play");
  await settle();
  assert.equal(stopped, 1);
  other.close();
  window.dispatchEvent(new Event("pagehide"));
});
