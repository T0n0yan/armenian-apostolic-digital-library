/**
 * Ճշգրիտ մարզը վիճակագրության համար. երբ ընթերցողը թույլ է տվել տեղորոշումը, հեռախոսում որոշում ենք,
 * թե որ մարզում է, և կայքին ուղարկում միայն մարզի կոդը (կոորդինատները չեն ուղարկվում)։
 * Մեկ անգամ ամեն մարզի համար. նույն մարզը կրկին չի ուղարկվում։
 */
import { ARMENIA_REGIONS } from "./armenia-regions";

const SENT_KEY = "library-presence-region";

/** Կետը օղակի ներսում է (ray casting). օղակը՝ [լայնություն, երկայնություն]։ */
function inRing(latitude: number, longitude: number, ring: Array<[number, number]>) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [latI, lngI] = ring[i];
    const [latJ, lngJ] = ring[j];
    if ((latI > latitude) !== (latJ > latitude) && longitude < ((lngJ - lngI) * (latitude - latI)) / (latJ - latI) + lngI) inside = !inside;
  }
  return inside;
}

/** Մարզի կոդը կետի համար, կամ null (Հայաստանից դուրս)։ */
export function regionAt(latitude: number, longitude: number): string | null {
  for (const [code, rings] of Object.entries(ARMENIA_REGIONS)) {
    if (rings.some((ring) => inRing(latitude, longitude, ring))) return code;
  }
  return null;
}

export async function reportRegion(latitude: number, longitude: number) {
  const region = regionAt(latitude, longitude);
  if (!region) return;
  let visitorId = "";
  try {
    if (localStorage.getItem(SENT_KEY) === region) return;
    visitorId = localStorage.getItem("library-visitor") ?? "";
    if (!visitorId) { visitorId = crypto.randomUUID(); localStorage.setItem("library-visitor", visitorId); }
  } catch { return; }
  const agent = navigator.userAgent;
  const platform = /iPhone|iPad|iPod/u.test(agent) || (/Macintosh/u.test(agent) && navigator.maxTouchPoints > 1) ? "ios"
    : /Android/u.test(agent) ? "android" : /Windows/u.test(agent) ? "windows" : /Macintosh|Mac OS X/u.test(agent) ? "macos" : /Linux|CrOS/u.test(agent) ? "linux" : "other";
  const response = await fetch("/api/presence", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ visitorId, platform, region }), keepalive: true }).catch(() => null);
  if (response?.ok) { try { localStorage.setItem(SENT_KEY, region); } catch { /* ոչինչ */ } }
}
