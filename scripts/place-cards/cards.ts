// Սրբավայրերի հղման քարտերը. public/og/places/<id>-day.jpg և -night.jpg, 1200×630։
// Տվյալներն ու լուսանկարները վերցնում է հանրային կայքից (դեռ միայն staging-ում եղած սրբավայրի համար՝ SITE=https://staging.apostolic.am)։ Ցանկը (list.ts), լուսանկարը, անունը կամ մոդելը փոխելուց հետո
// նորից աշխատեցնել և app/utils/place-share.ts-ում մեծացնել VERSION-ը.
//   pnpm exec tsx scripts/place-cards/cards.ts [id …]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { Page } from "playwright";

import { placeMediaUrl } from "../../app/utils/places";
import { openStage } from "../church3d/cards/stage.mjs";
import { cardHtml, type CardPlace, type Picture } from "./card";
import { MODELS, PHOTOS } from "./list";

type SitePlace = CardPlace & { cover: string | null };
const SITE = process.env.SITE ?? "https://apostolic.am", OUT = "public/og/places", CARDS = "app/data/place-cards.json";
const only = process.argv.slice(2);
const dataUrl = (bytes: Uint8Array, type: string) => `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;

/** Բոլոր հրապարակված սրբավայրերը՝ /places էջի տվյալներից (React Router-ի հարթեցված JSON)։ */
async function sitePlaces(): Promise<SitePlace[]> {
  const flat = JSON.parse((await (await fetch(`${SITE}/places.data`)).text()).split("\n")[0]) as unknown[];
  const value = (index: number): unknown => {
    const item = index < 0 ? null : flat[index];
    if (Array.isArray(item)) return item.map(value);
    return item && typeof item === "object" ? Object.fromEntries(Object.entries(item).map(([key, at]) => [flat[Number(key.slice(1))], value(at as number)])) : item;
  };
  return value(flat.indexOf("places") + 1) as SitePlace[];
}

const places = await sitePlaces();
const byId = new Map(places.map((place) => [place.id, place]));
const grain = dataUrl(readFileSync("app/assets/paper-grain.webp"), "image/webp");
const stage = await openStage();
const cards = JSON.parse(readFileSync(CARDS, "utf8")) as Record<string, { name: string; region: string; photo?: string }>;
mkdirSync(OUT, { recursive: true });

async function save(page: Page, place: SitePlace, picture: Picture, time: "day" | "night") {
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.evaluate(async (html) => {
    document.body.style.margin = "0";
    document.body.innerHTML = html;
    await Promise.all([document.fonts.load('600 60px "Noto Serif Armenian"', "Սուրբ"), document.fonts.load('400 30px "Noto Serif Armenian"', "Սուրբ"), ...[...document.images].map((image) => image.decode())]);
  }, cardHtml(place, places, picture, time === "night", grain));
  await page.screenshot({ path: `${OUT}/${place.id}-${time}.jpg`, type: "jpeg", quality: 86 });
  await page.close();
}

async function photoOf(place: SitePlace): Promise<Picture> {
  if (!place.cover) throw new Error(`${place.id}. լուսանկար չկա`);
  const response = await fetch(`${SITE}${placeMediaUrl(place.cover)}`);
  if (!response.ok) throw new Error(`${place.id}. լուսանկարը չբացվեց (${response.status})`);
  const src = dataUrl(new Uint8Array(await response.arrayBuffer()), response.headers.get("content-type") ?? "image/webp");
  const probe = await stage.browser.newPage();
  const ratio = await probe.evaluate(async (source) => { const image = new Image(); image.src = source; await image.decode(); return image.height / image.width; }, src);
  await probe.close();
  const [left, top, width] = PHOTOS[place.id];
  return { src, box: { left, top, width, height: width * ratio } };
}

async function draw(id: string) {
  const place = byId.get(id);
  if (!place) throw new Error(`${id}. կայքում չկա`);
  const picture = MODELS[id] ? null : await photoOf(place);
  for (const time of ["day", "night"] as const) {
    if (picture) await save(await stage.open(""), place, picture, time);
    else { const { page, shot } = await stage.shoot(MODELS[id], time); await save(page, place, { src: shot }, time); }
  }
  cards[id] = { name: place.name, region: place.region, ...(picture ? { photo: place.cover! } : {}) };
  console.log(id);
}

const queue = [...Object.keys(MODELS), ...Object.keys(PHOTOS)].filter((id) => !only.length || only.includes(id));
// Երեքական միասին, որ համակարգիչը չծանրաբեռնվի
await Promise.all([1, 2, 3].map(async () => { for (let id = queue.shift(); id; id = queue.shift()) await draw(id); }));
await stage.close();
writeFileSync(CARDS, `${JSON.stringify(Object.fromEntries(Object.entries(cards).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);

// Ինչ է անում այս ֆայլը. նկարում է սրբավայրերի հղման քարտերը և գրում, թե ինչի համար են (app/data/place-cards.json). էջում դնում է app/utils/place-share.ts-ը։
