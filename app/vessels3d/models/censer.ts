import { Group, Mesh, SphereGeometry, TorusGeometry, Vector3 } from "three";
import ASSETS from "../assets.json";
import { type SmokeSource } from "../smoke-fluid";
import type { Bench } from "./bench";
import { censerCoal } from "./charcoal";
import { buildLathe } from "./lathe";
import { chain, metal } from "./pieces";
import { incenseSmoke } from "./smoke";
import { handSpeed, springy } from "../motion";
import { pendulum, hangingBell } from "./swing";
import { type Lathe, HEIGHT } from "./types";

/** Բուրվառի շղթաներ, վերևի օղակ և կախված զանգուլակներ (բոլորը՝ ճոճվող խմբի ներսում)։ */
function censerChains(bench: Bench, group: Group, scale: number, bottom: number, attachY: number, attachR: number, lidY: number, lidR: number, topY: number, centerY = lidY) {
  const { disposables } = bench;
  // Շղթաները՝ հնացած արծաթ, զանգուլակները՝ արույր (ինչպես նոր բուրվառի նկարում)։
  const chainMaterial = metal("dark");
  const bellMaterial = metal("gold");
  disposables.push(chainMaterial, bellMaterial);
  const top = new Vector3(0, topY, 0);
  const link = 0.07;
  const angles = [Math.PI / 2, Math.PI / 2 + (2 * Math.PI) / 3, Math.PI / 2 + (4 * Math.PI) / 3];
  for (const a of angles) {
    const low = new Vector3(Math.sin(a) * attachR, (bottom - attachY) * scale, Math.cos(a) * attachR);
    const through = new Vector3(Math.sin(a) * (lidR + 0.02), (bottom - lidY) * scale, Math.cos(a) * (lidR + 0.02));
    const lower = chain(low, through, link, chainMaterial);
    const upper = chain(through, top.clone().add(new Vector3(Math.sin(a) * 0.04, 0, Math.cos(a) * 0.04)), link, chainMaterial);
    group.add(lower, upper);
    disposables.push(lower.geometry, upper.geometry);
  }
  // Կենտրոնական շղթա՝ կափարիչը բարձրացնելու համար։
  // Սկսվում է խաչի գագաթից (ոչ թե կափարիչի ներսից, որ դատարկ կափարիչի բացվածքներից չերևա)։
  const center = chain(new Vector3(0, (bottom - centerY) * scale, 0), top, link, chainMaterial);
  center.userData.lid = true;
  group.add(center);
  disposables.push(center.geometry);
  // Զանգուլակներ՝ շղթաներից կախված փոքր կեռիկներով։
  const sphere = new SphereGeometry(1, 28, 18);
  disposables.push(sphere);
  // 6 զանգուլակ՝ ամեն շղթայի վրա երկուսը (7-րդը՝ գմբեթիկի ներսում, buildCenser)։
  const bells = [0.44, 0.5, 0.47, 0.58, 0.64, 0.61].map((t, i) => {
    const a = angles[i % 3];
    const from = new Vector3(Math.sin(a) * (lidR + 0.02), (bottom - lidY) * scale, Math.cos(a) * (lidR + 0.02));
    const bell = hangingBell(bench, 0.062, 0.05, bellMaterial, sphere);
    bell.position.copy(from.lerp(top, t)).add(new Vector3(Math.sin(a) * 0.03, 0, Math.cos(a) * 0.03));
    group.add(bell);
    return bell;
  });
  const ringGeometry = new TorusGeometry(0.1, 0.018, 10, 32);
  disposables.push(ringGeometry);
  const ring = new Mesh(ringGeometry, chainMaterial);
  ring.position.set(0, topY + 0.09, 0);
  group.add(ring);
  return bells;
}

export async function buildCenser(bench: Bench) {
  const { camera, root, disposables, tick, fit } = bench;
  const data = ASSETS.burvar as Lathe;
  const { scale, bottom, meshes, flats, inner } = await buildLathe(bench, data, "silver");
  // Ներսը՝ մրոտ, մուգ (ոչ թե փայլուն մետաղ), ինչպես խնկամանում։
  inner.color.set(0x2c2722); inner.roughness = 0.8; inner.envMapIntensity = 0.25;
  const [lidRows, bowlRows] = data.parts;
  const lidBottom = Math.max(...lidRows.map((r) => r[0]));
  const lidTop = Math.min(...lidRows.map((r) => r[0]));
  const lidR = Math.max(...lidRows.map((r) => r[1])) * scale;
  const bowlTop = Math.min(...bowlRows.map((r) => r[0]));
  const rimR = bowlRows.slice(0, 12).reduce((m, r) => Math.max(m, r[1]), 0);
  const floor = bowlRows.find((r) => r[0] > bowlTop + 20 && r[1] < rimR * 0.62)?.[0] ?? bowlTop + 200;
  const coalY = bowlTop + (floor - bowlTop) * 0.12;
  const coalR = (bowlRows.reduce((best, r) => (Math.abs(r[0] - coalY) < Math.abs(best[0] - coalY) ? r : best), bowlRows[0])[1]) * scale * 0.94;
  // Շղթաները՝ ավելի երկար (տիրոջ խնդրանքով)։
  const topY = HEIGHT * 1.85;

  // Ամբողջ բուրվառը՝ ճոճանակ վերևի օղակից։
  const swing = new Group();
  swing.position.y = topY;
  const body = new Group();
  body.position.y = -topY;
  swing.add(body);
  // Կախված է. գետնի ստվերը պետք չէ։
  for (const child of [...root.children]) { root.remove(child); if (!child.userData.shadow) body.add(child); }
  root.add(swing);
  const bells = censerChains(bench, body, scale, bottom, bowlTop + 20, rimR * scale * 0.98, lidBottom - 30, lidR * 0.92, topY, Math.min(...data.flats.map((f) => f[1])));
  const coalVents = censerCoal(bench, body, (bottom - coalY) * scale, coalR);

  // Կափարիչ՝ բարձրանում/իջնում է կենտրոնական շղթայով։
  // 7-րդ զանգուլակը՝ գմբեթիկի ներսում, կամարների տակ կախված (երևում է բացվածքներից), շարժվում է կափարիչի հետ։
  const [hookTop, hookEnd, bellR] = data.bell ?? [0, 0, 0];
  const bellGeometry = new SphereGeometry(1, 24, 16), bellMaterial = metal("gold");
  disposables.push(bellGeometry, bellMaterial);
  const cupBell = hangingBell(bench, bellR * scale, (hookEnd - hookTop) * scale, bellMaterial, bellGeometry);
  cupBell.position.y = (bottom - hookTop) * scale;
  cupBell.visible = !!data.bell;
  body.add(cupBell);
  bells.push(cupBell);
  const lid = [meshes[0], ...flats, cupBell];
  for (const mesh of lid) mesh.userData.baseY = mesh.position.y;
  const closedDrop = (bowlTop - lidBottom + 6) * scale;
  // Նկարում կափարիչը նստած է ամանին (փակ). բացելիս բարձրանում է շղթայով։
  const openLift = bowlTop - lidBottom < 20 ? (lidBottom - lidTop) * scale * 0.95 : 0;
  let open = true, progress = 1;
  bench.lidToggle = () => { open = !open; return open; };

  // Բուրվառ՝ մինչև ~20° ճոճում, զանգուլակները՝ քշոցի պես (թեթև, մինչև ~25°)։
  const sway = pendulum(2.9, 0.42, 0.42);
  // Պտտելիս շղթաները ոլորվում են և հետո ետ բացվում
  const twist = springy(16, 1.5, 0.9);
  const bellSwing = bells.map(() => pendulum(7 + Math.random() * 1.5, 1.6, 0.45));
  const hand = handSpeed(bench);
  let last = 0, lastVx = 0, lastVz = 0;
  // Հպումը հրում է բուրվառը հպված կողմից դեպի հետ, ինչպես սարկավագի ձեռքի շարժումը
  bench.push = (at) => {
    const away = Math.atan2(at.x - camera.position.x, at.z - camera.position.z), power = 0.95;
    sway.kick(-Math.cos(away) * power, Math.sin(away) * power);
  };
  tick.push((t, dt) => {
    const goal = open ? 1 : 0;
    progress += Math.sign(goal - progress) * Math.min(Math.abs(goal - progress), dt * 1.2);
    const ease = progress * progress * (3 - 2 * progress);
    for (const mesh of lid) mesh.position.y = mesh.userData.baseY - (1 - ease) * closedDrop + ease * openLift;
    // Խաչը հարթ է (մեկ լուսանկարից). կողքից նայելիս կանհետանար, ուստի միշտ դեմքով դեպի դիտողն է։
    for (const f of flats) f.rotation.y = Math.atan2(camera.position.x, camera.position.z);
    // Ձեռքով շարժելիս բուրվառը հետ է մնում շարժումից (դիտողի աջ-ձախով), կանգնելիս առաջ է գալիս և երկար, մեղմ ճոճվում։
    const { side } = hand(dt), jump = Math.max(-2.4, Math.min(2.4, side - last));
    last = side;
    const angle = Math.atan2(camera.position.x, camera.position.z), force = jump * 0.34;
    sway.kick(force * Math.sin(angle) * -1, force * Math.cos(angle) * -1);
    sway.step(dt, Math.sin(t * 0.6) * 0.02, Math.cos(t * 0.45) * 0.015);
    swing.rotation.set(sway.st.x, twist(Math.max(-0.7, Math.min(0.7, -side * 0.14)), dt), sway.st.z);
    // Զանգուլակներ՝ հերթական փոքր ճոճանակներ, որոնց հրում է բուրվառի արագացումը։
    const ax = sway.st.vx - lastVx, az = sway.st.vz - lastVz;
    lastVx = sway.st.vx; lastVz = sway.st.vz;
    bellSwing.forEach((b, i) => {
      b.kick(-ax * 0.9, -az * 0.9);
      b.step(dt, Math.sin(t * 1.3 + i) * 0.15, Math.cos(t * 1.1 + i * 2) * 0.12);
      bells[i].rotation.x = b.st.x; bells[i].rotation.z = b.st.z;
    });
  });
  const lidLocal = new Vector3(0, (bottom - lidTop) * scale, 0);
  // Ծխի մեկ աղբյուր. բաց՝ ածուխից (կափարիչի տակ տարածվում և եզրից դուրս է գալիս), փակ՝ կափարիչի գագաթից։
  const coalTop = new Vector3(0, (bottom - coalY) * scale + coalR * 0.3, 0);
  // Մեկ աղբյուր՝ ածուխը. ծուխը բարձրանում է ամանից, անցնում կափարիչի ներսով և դուրս գալիս գագաթից, ինչպես իրականում։
  // Փակ կափարիչով՝ շատ կամաց. քիչ ծուխ, դանդաղ բարձրանում է։
  // Խնկամանի նույն ծուխը (հեղուկի սիմուլյացիա)՝ մի քանի խնկահատիկից։ Աղբյուրները շարժվում են բուրվառի հետ (ճոճվելիս
  // ծուխը հետ է մնում, ինչպես իրականում)։ Փակ կափարիչով ծուխը խիստ թուլանում է (դուրս է գալիս միայն անցքերից)։
  const wv = coalVents.map(() => new Vector3());
  const cupW = rimR * scale * 2;
  root.updateMatrixWorld(true);
  const coalW = body.localToWorld(coalTop.clone());
  // Կափարիչը ծակոտկեն է. ծուխը (թույլ) դուրս է գալիս բացվածքներից։ Ծխի հարթությունը միշտ դեմքով է դեպի
  // դիտողը, ուստի աղբյուրները դրվում են կափարիչի եզրերին՝ դիտողի տեսանկյունից աջ ու ձախ (գմբեթ և գմբեթիկ)։
  const rowR = (y: number) => lidRows.reduce((b, r) => (Math.abs(r[0] - y) < Math.abs(b[0] - y) ? r : b), lidRows[0])[1] * scale;
  const domeY = lidTop + (lidBottom - lidTop) * 0.7, cupY = lidTop + (lidBottom - lidTop) * 0.4;
  const holes = [[domeY, rowR(domeY) * 0.95, 1], [cupY, rowR(cupY) * 0.95, 0.7]];
  const lidAt = new Vector3(), side = new Vector3();
  incenseSmoke(bench, new Vector3(0, coalW.y - coalR * 0.15, 0), cupW * 3, HEIGHT * 1.5,
    () => {
      // ածուխից մինչև կափարիչ սյունը երկար է. ավելի մեղմ ու լայն աղբյուր, որ «ապակե ձող» չթվա
      const k = progress * progress; // 1՝ բաց, 0՝ փակ
      const list: SmokeSource[] = coalVents.map((v, i) => ({ at: v.obj.getWorldPosition(wv[i]), strength: v.strength * 0.55 * (0.2 + 0.8 * k), radius: cupW * (0.03 + 0.016 * v.strength) * (0.6 + 0.4 * k) }));
      // աջ ուղղությունը դիտողի համար (հորիզոնական)
      side.set(camera.position.z, 0, -camera.position.x).normalize();
      const lift = meshes[0].position.y - meshes[0].userData.baseY;
      for (const [y, r, w] of holes) for (const dir of [-1, 1]) {
        lidAt.set(0, (bottom - y) * scale + lift, 0);
        body.localToWorld(lidAt).addScaledVector(side, dir * r);
        list.push({ at: lidAt.clone(), strength: 0.65 * w * (1 - 0.4 * k), radius: cupW * 0.035 });
      }
      return list;
    }, 0.35);
  bench.target = new Vector3(0, HEIGHT * 0.82, 0);
  bench.distance = fit(HEIGHT * 1.75, 1.3);
}

// Ինչ է անում այս ֆայլը. բուրվառը՝ շղթաներով, կափարիչով, զանգուլակներով. կանչում է build.ts-ը։
