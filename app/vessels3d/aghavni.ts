// Մյուռոնաթափ աղունիկ՝ ամբողջը կոդով (առանց լուսանկարի)։ Տիրոջ 5 նկարը՝ design/vessels/sources/aghavni-*.jpg (2026-12-12)։
// Աղունիկը կանգնած է գնդի վրա, գունդը՝ ոտքի վրա (տերևներ), ոտքը՝ ֆիլիգրանով հիմքի և ութանկյուն տակդիրի վրա։
// Մարմինը՝ մի քանի էլիպսոիդի սահուն միացում (SDF), փետուրները՝ ռելիեֆ (երկրաչափություն + bump)։
// Թևերն ու պոչը՝ առանձին փետուրներից։ Մեջքին՝ ծխնիով կափարիչ, ներսում՝ մյուռոն. բացվում/փակվում է։
// Չափերը՝ միավորներով. տակդիրի տակը՝ 0, գլխի գագաթը՝ ≈98։
import { addBase } from "./dove/base";
import { addBody } from "./dove/body";
import { createKit, type Ctx } from "./dove/kit";
import { addLegs } from "./dove/legs";
import { addLid } from "./dove/lid";
import { pause } from "./dove/util";
import { addTail, addWings } from "./dove/wings";

export async function buildChrismDove(ctx: Ctx) {
  const kit = await createKit(ctx);
  await pause();
  addBase(kit);
  const topY = addBody(kit);
  await pause();
  addWings(kit);
  await pause();
  addTail(kit);
  await pause();
  addLegs(kit);
  const pivot = addLid(kit, topY);
  const { k, top, model } = kit;
  const shadow = ctx.shadow(26);
  shadow.position.y = 0.05;
  model.add(shadow);

  // Բացել/փակել
  const OPEN = 1.95;
  let open = false, progress = 0;
  ctx.tick.push((_t, dt) => {
    const goal = open ? 1 : 0;
    progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 0.9);
    const e = progress * progress * (3 - 2 * progress);
    pivot.rotation.z = OPEN * e;
  });
  return { toggle: () => { open = !open; return open; }, maxR: 38 * k, topY: top * k, centerX: -8 * k };
}

// Ինչ է անում այս ֆայլը. հավաքում է մյուռոնաթափ աղավնին իր մասերից (dove/) և բացում կափարիչը. կանչում է models/build.ts-ը։
