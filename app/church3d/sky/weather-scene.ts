// Եղանակը եկեղեցու շուրջը. հավաքում է քարերի հետքը (coat), ծածկը (cover) և տեղումները (fall)։
import { type Group, type Scene, type WebGLRenderer } from "three";
import { createCoat } from "./coat";
import { createCover } from "./cover";
import type { Daylight } from "./daylight";
import { createFall } from "./fall";
import { dayShare, type Weather } from "./weather";

export function createWeather(scene: Scene) {
  const cover = createCover(), coat = createCoat(cover.uniforms), fall = createFall();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let now: Weather | null = null, model: Group | null = null, reach = 1, shot: Group | null = null;
  scene.add(...fall.objects);
  return {
    dress: coat.wear,
    fit(next: Group, size: number) { model = next; reach = size; fall.fit(size); },
    set(weather: Weather | null, height: number, light: Daylight) {
      now = weather;
      const { wet, lying, mist, mistFrom, mistColor } = coat.uniforms;
      wet.value = weather?.rain ? 0.55 + 0.45 * weather.rain : 0;
      lying.value = weather?.lying ?? 0;
      mist.value = weather?.fog ?? 0;
      mistFrom.value = reach * 2.4;
      mistColor.value.setRGB(...light.low.map((part) => part / 255) as [number, number, number]);
      // Երկնքի գույները sRGB են, իսկ խառնելը՝ վերջնական գույնի վրա, ուստի չենք փոխակերպում
      fall.set(calm ? 0 : weather?.rain ?? 0, calm ? 0 : weather?.snow ?? 0, weather?.lying ?? 0, dayShare(height), light.low);
    },
    /** Անձրև կամ ձյուն է գալիս. պատկերն անընդհատ շարժվում է։ */
    falling: () => !calm && Boolean(now?.rain || now?.snow),
    /** Ամեն կադրից առաջ։ Ծածկը վերևից նկարում ենք միայն պետք եղած ժամանակ և մեկ անգամ ամեն եկեղեցու համար։ */
    tick(renderer: WebGLRenderer) {
      if (!now) return;
      if (model && shot !== model && (now.rain || now.lying)) { cover.shoot(renderer, scene, model, reach); shot = model; }
      const clock = calm ? 0 : (performance.now() / 1000) % 3600;
      coat.uniforms.clock.value = clock;
      fall.tick(clock, renderer.domElement.height);
    },
    dispose() { cover.dispose(); fall.dispose(); },
  };
}

// Ինչ է անում այս ֆայլը. ցույց է տալիս եղանակը 3D պատուհանում. կանչում է types-light.ts-ը։
