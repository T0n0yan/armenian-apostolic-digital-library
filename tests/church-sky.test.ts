import assert from "node:assert/strict";
import test from "node:test";
import { brightness, daylight, isDark } from "../app/church3d/sky/daylight";
import { CHURCH_PLACES } from "../app/church3d/sky/places";
import { clockAt, HORIZON, otherTime, phaseOf, shadeWay, sunOver, travel } from "../app/church3d/sky/sun-path";
import { skyLight } from "../app/church3d/sky/weather";
import { CHURCH_TYPES } from "../app/church3d/types";
import { churchWeather, toWeather } from "../app/data/church-weather.server";
import { sunPosition } from "../shared/sun";
import { sunTimes } from "../shared/theme";

const at = (text: string) => Date.parse(`${text}:00+04:00`);

test("Ամեն եկեղեցի ունի իր տեղը Հայաստանի և Արցախի սահմաններում, խորանը՝ դեպի արևելք", () => {
  for (const { id } of CHURCH_TYPES) {
    const place = CHURCH_PLACES[id];
    assert.ok(place, id);
    assert.ok(place.latitude > 38.8 && place.latitude < 41.4 && place.longitude > 43.4 && place.longitude < 47, id);
    assert.ok(Math.abs(place.faces - 90) < 30, id); // Ամբերդի Վահրամաշենն իրոք 61° է նայում (OpenStreetMap)
  }
});

test("Արևի դիրքը. կեսօրին հարավում է, ծագում և մայր է մտնում նույն պահին, ինչ կայքի թեման է հաշվում", () => {
  const { latitude, longitude } = CHURCH_PLACES.etchmiadzin;
  const noon = sunPosition(new Date("2026-06-21T09:05:00Z"), latitude, longitude);
  assert.ok(Math.abs(noon.azimuth - 180) < 3 && Math.abs(noon.height - (90 - latitude + 23.44)) < 0.5, JSON.stringify(noon));
  for (const day of ["2026-06-21T08:00:00Z", "2026-12-27T08:00:00Z"]) {
    const times = sunTimes(new Date(day), latitude, longitude);
    assert.ok(times);
    for (const time of [times.sunrise, times.sunset]) assert.ok(Math.abs(sunPosition(time, latitude, longitude).height - HORIZON) < 0.3, time.toISOString());
  }
});

test("Մոդելի առանցքներով արևը կեսօրին հարավից է, երեկոյան՝ արևմուտքից", () => {
  assert.ok(sunOver("zvartnots", at("2026-12-27T13:00")).way[0] > 0.8);
  assert.ok(sunOver("zvartnots", at("2026-06-21T20:00")).way[2] > 0.8);
  assert.ok(sunOver("zvartnots", at("2026-06-21T06:30")).way[2] < -0.8);
});

test("Կոճակը ցերեկից տանում է մութ գիշեր, գիշերից՝ ցերեկ, ժամանակը միշտ առաջ է գնում", () => {
  for (const { id } of CHURCH_TYPES) for (const day of ["2026-06-21", "2026-12-27"]) for (const hour of ["00:30", "05:00", "09:00", "14:00", "17:45", "20:40", "23:00"]) {
    const now = at(`${day}T${hour}`), other = otherTime(id, now), name = `${id} ${day} ${hour}`;
    assert.ok(other > now, name);
    assert.equal(sunOver(id, now).height >= HORIZON, sunOver(id, other).height < -15, name);
    const path = travel(id, now, other);
    for (let last = now, i = 0; i <= 50; i++) { const time = path(i / 50); assert.ok(time >= last, name); last = time; }
    assert.ok(Math.abs(path(0) - now) < 1000 && Math.abs(path(1) - other) < 1000, name);
    const back = travel(id, other, now)(1);
    assert.equal((back - now) % 86_400_000, 0, name);
  }
});

test("Պահի անունն ու ժամը", () => {
  assert.equal(phaseOf("gayane", at("2026-12-27T13:00")), "ցերեկ");
  assert.equal(phaseOf("gayane", at("2026-12-27T17:20")), "մայրամուտ");
  assert.equal(phaseOf("gayane", at("2026-12-27T18:00")), "մթնշաղ");
  assert.equal(phaseOf("gayane", at("2026-12-27T23:00")), "գիշեր");
  assert.equal(phaseOf("gayane", at("2026-12-27T08:10")), "արշալույս");
  assert.equal(phaseOf("gayane", at("2026-12-27T08:40")), "արևածագ");
  assert.equal(clockAt(at("2026-12-27T17:20")), "17:20");
});

test("Լույսը. լամպերը մթնշաղին դանդաղ են վառվում, վրայի գրությունը միշտ կարդացվում է", () => {
  assert.equal(daylight(20).lamps, 0);
  assert.equal(daylight(-20).lamps, 1);
  for (let height = 5; height > -20; height -= 0.5) assert.ok(daylight(height - 0.5).lamps >= daylight(height).lamps, String(height));
  const weathers = [null, { cloud: 1, rain: 1, snow: 0, lying: 0, fog: 0 }, { cloud: 0.9, rain: 0, snow: 1, lying: 1, fog: 0 }, { cloud: 0.85, rain: 0, snow: 0, lying: 0, fog: 0.8 }];
  // app.css-ի --ink-ը ցերեկը և գիշերը։ Մգանալու պահին 4,5-ը հնարավոր չէ ոչ մի գույնով, այդ վայրկյաններին օգնում է տառերի ստվերը (guide-stage.css)
  for (let height = -30; height <= 70; height += 0.5) for (const weather of weathers) {
    const light = skyLight(height, weather), sky = brightness(light.top), ink = isDark(light) ? 0.925 : 0.0166;
    const contrast = (Math.max(sky, ink) + 0.05) / (Math.min(sky, ink) + 0.05);
    assert.ok(contrast >= 3.75, `${height} ${JSON.stringify(weather)}: ${contrast.toFixed(2)}`);
  }
});

test("Եղանակի կոդերը. պարզ և քիչ ամպամած օրը ոչինչ չի փոխում", () => {
  assert.equal(toWeather(undefined), null);
  assert.equal(toWeather({ cloud_cover: 90 }), null);
  assert.equal(toWeather({ weather_code: 0, cloud_cover: 0, snow_depth: 0 }), null);
  assert.equal(toWeather({ weather_code: 2, cloud_cover: 55, snow_depth: null }), null);
  assert.deepEqual(toWeather({ weather_code: 3, cloud_cover: 100, snow_depth: 0 }), { cloud: 1, rain: 0, snow: 0, lying: 0, fog: 0 });
  assert.ok(toWeather({ weather_code: 63, cloud_cover: 80, snow_depth: 0 })!.rain > 0.5);
  assert.ok(toWeather({ weather_code: 73, cloud_cover: 100, snow_depth: 0 })!.lying > 0.3);
  assert.ok(toWeather({ weather_code: 0, cloud_cover: 0, snow_depth: 0.1 })!.lying === 1);
  assert.ok(toWeather({ weather_code: 45, cloud_cover: 100, snow_depth: 0 })!.fog > 0);
});

test("Եղանակի ծառայությունը հարցվում է կես ժամը մեկ. չաշխատելիս մնում է վերջին եղանակը, հետո՝ պարզ", async (t) => {
  let stored: Response | undefined, calls = 0, works = true, now = Date.parse("2026-12-27T10:00:00Z");
  const kept = { caches: Object.getOwnPropertyDescriptor(globalThis, "caches"), fetch: globalThis.fetch };
  t.after(() => { globalThis.fetch = kept.fetch; if (kept.caches) Object.defineProperty(globalThis, "caches", kept.caches); else delete (globalThis as { caches?: unknown }).caches; });
  Object.defineProperty(globalThis, "caches", { configurable: true, value: { default: { match: async () => stored?.clone(), put: async (_: string, next: Response) => { stored = next; } } } });
  t.mock.method(Date, "now", () => now);
  t.mock.method(console, "error", () => undefined);
  globalThis.fetch = (async (url: string) => {
    calls++;
    if (!works) return new Response("{}", { status: 429 });
    assert.equal(new URL(url).searchParams.get("latitude")?.split(",").length, CHURCH_TYPES.length);
    return Response.json(CHURCH_TYPES.map(({ id }) => ({ current: { weather_code: id === "gayane" ? 63 : 0, cloud_cover: 0, snow_depth: 0 } })));
  }) as typeof fetch;
  const ask = async (minutes: number) => { now += minutes * 60_000; const answer = await churchWeather(() => undefined); return [Object.keys(answer).join(), calls]; };
  assert.deepEqual(await Promise.all([ask(0), ask(0)]), [["gayane", 1], ["gayane", 1]]);
  assert.deepEqual(await ask(20), ["gayane", 1]);
  assert.deepEqual(await ask(11), ["gayane", 2]);
  works = false;
  assert.deepEqual(await ask(31), ["gayane", 3]);
  assert.deepEqual(await ask(2), ["gayane", 3]); // սխալից հետո հինգ րոպե չի հարցնում
  assert.deepEqual(await ask(4), ["gayane", 4]);
  assert.deepEqual(await ask(160), ["", 5]);
});

test("Ստվերը գնում է արևի ուղղությամբ, բայց ցածր արևից եկեղեցուց երկու բարձրությունից հեռու չի ընկնում", () => {
  for (const { id } of CHURCH_TYPES) for (const day of ["2026-12-21", "2026-06-21"]) for (let hour = 5; hour < 22; hour++) {
    const sun = sunOver(id, at(`${day}T${String(hour).padStart(2, "0")}:00`)), [x, y, z] = shadeWay(sun);
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-9);
    assert.ok(Math.hypot(x, z) / y < 2, `${id} ${day} ${hour}`);
    assert.ok(Math.abs(x * sun.way[2] - z * sun.way[0]) < 1e-9 && x * sun.way[0] + z * sun.way[2] > 0);
    if (sun.height > 45) assert.ok(Math.abs(y - sun.way[1]) < 1e-9); // բարձր արևն իրականն է
  }
});

// Ինչ է անում այս ֆայլը. ստուգում է եկեղեցու պատուհանի ժամը, արևը, լույսը և եղանակը (app/church3d/sky/, shared/sun.ts)։
