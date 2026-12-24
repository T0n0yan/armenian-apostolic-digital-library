// Խնկի ծուխ՝ հեղուկի իսկական սիմուլյացիա վիդեոքարտի վրա (Navier–Stokes, «stable fluids»)։
// Ծուխը հաշվվում է ուղղահայաց հարթության վրա, որը պտտվում է միայն ուղղահայաց առանցքի շուրջը՝
// միշտ դեմքով դեպի տեսախցիկ։ Ամեն խնկահատիկ իր տաք սյունն է տալիս. սյուները բարձրանում են,
// ոլորվում, իրար փաթաթվում և վերևում լայնանում են մետաքսե շարֆի պես։
// Որակը (ցանցի չափը) ընտրվում է սարքից և իջնում է, եթե կադրերը դանդաղում են։
import { ClampToEdgeWrapping, DoubleSide, Group, HalfFloatType, LinearFilter, Mesh, NormalBlending, OrthographicCamera, PlaneGeometry,
  RGBAFormat, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, type Camera, type Texture, type WebGLRenderer } from "three";
import { MAX_SOURCES, vert, FRAG, displayVert, displayFrag } from "./smoke-shaders";
import { EPS, MAX_DT, PREWARM, STEP, TIERS, VISC, WARM_STEPS } from "./smoke-tiers";

/** Ծխի աղբյուր. դիրքը, ուժը (0–1+) և սյան շառավիղը աշխարհի միավորով։ */
export type SmokeSource = { at: Vector3; strength: number; radius: number };
export type FluidSmoke = { group: Group; ready: Promise<unknown>; filling: () => boolean; update: (t: number, dt: number, wind: number) => void; dispose: () => void };

/** Արդյոք սարքը կարող է նկարել half-float տեքստուրաների մեջ (առանց դրա՝ հին ծուխը)։ */
export function fluidSupported(renderer: WebGLRenderer) {
  return renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
}

/**
 * @param bottom ծխի հարթության ներքևի կենտրոնը (աշխարհում)
 * @param width, height հարթության չափերը
 * @param sources ամեն կադրում՝ խնկահատիկների դիրքերը և ուժը
 * @param light թույլ հեռախոս. միշտ ամենաթեթև աստիճանը
 * @param calm ներքևի հանգիստ (ուղիղ) սյան երկարությունը. 1՝ խնկաման, փոքրը՝ ավելի շուտ է ոլորվում (բուրվառ)
 */
export function createFluidSmoke(renderer: WebGLRenderer, camera: Camera, bottom: Vector3, width: number, height: number, sources: () => SmokeSource[], light: boolean, calm = 1): FluidSmoke {
  const aspect = width / height;
  // Ամեն բացման ժամանակ՝ այլ ձև (ծուխը երբեք չի կրկնվում)։
  const seed = Math.random() * 1000;
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  const forced = (globalThis as { __smokeTier?: number }).__smokeTier;
  let tier = forced ?? (light ? 0 : coarse ? 1 : 2);

  const passScene = new Scene();
  const passCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new Mesh(new PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  passScene.add(quad);
  const mats: ShaderMaterial[] = [];
  const pass = (frag: string, uniforms: Record<string, { value: unknown }>) => {
    const m = new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
    mats.push(m);
    return m;
  };
  const u = <T,>(value: T) => ({ value });
  const srcU = u(Array.from({ length: MAX_SOURCES }, () => new Vector4()));
  const sim = {
    advect: pass(FRAG.advect, { vel: u(null), src: u(null), dt: u(0), aspect: u(aspect), decay: u(new Vector4(1, 1, 1, 1)), amb: u(0), base: u(0) }),
    forces: pass(FRAG.forces, { vel: u(null), dye: u(null), dt: u(0), aspect: u(aspect), time: u(0), src: srcU, count: u(0), buoy: u(1.1), rise: u(0.5), base: u(0), calm: u(1), texel: u(new Vector2()), visc: u(0.2) }),
    emit: pass(FRAG.emit, { dye: u(null), dt: u(0), aspect: u(aspect), src: srcU, count: u(0) }),
    curl: pass(FRAG.curl, { vel: u(null), texel: u(new Vector2()) }),
    vort: pass(FRAG.vort, { vel: u(null), curl: u(null), dt: u(0), eps: u(EPS), base: u(0), calm: u(1), texel: u(new Vector2()) }),
    div: pass(FRAG.div, { vel: u(null), texel: u(new Vector2()) }),
    pressure: pass(FRAG.pressure, { p: u(null), dv: u(null), texel: u(new Vector2()) }),
    grad: pass(FRAG.grad, { p: u(null), vel: u(null), texel: u(new Vector2()) }),
    scale: pass(FRAG.scale, { src: u(null), k: u(1) }),
    copy: pass(FRAG.copy, { src: u(null) }),
  };

  const target = (w: number, h: number) => new WebGLRenderTarget(w, h, {
    type: HalfFloatType, format: RGBAFormat, minFilter: LinearFilter, magFilter: LinearFilter,
    wrapS: ClampToEdgeWrapping, wrapT: ClampToEdgeWrapping, depthBuffer: false, stencilBuffer: false,
  });
  const pair = (w: number, h: number) => {
    const p = { read: target(w, h), write: target(w, h), swap() { const t = p.read; p.read = p.write; p.write = t; } };
    return p;
  };
  type Pair = ReturnType<typeof pair>;
  let vel: Pair, dye: Pair, prs: Pair, dvT: WebGLRenderTarget, curlT: WebGLRenderTarget;
  const simTexel = new Vector2(), dyeTexel = new Vector2();

  const run = (m: ShaderMaterial, out: WebGLRenderTarget) => {
    quad.material = m;
    renderer.setRenderTarget(out);
    renderer.render(passScene, passCam);
  };
  /** Ցանցերը ստեղծել տվյալ որակով. եթե նախկինը կա, ծուխը տեղափոխել նորի մեջ (առանց թռիչքի)։ */
  function allocate(next: number) {
    const cfg = TIERS[next];
    const sh = cfg.sim, sw = Math.max(8, Math.round(sh * aspect)), dh = cfg.dye, dw = Math.max(8, Math.round(dh * aspect));
    const old = vel ? { vel, dye } : null;
    vel = pair(sw, sh); dye = pair(dw, dh); prs = pair(sw, sh); dvT = target(sw, sh); curlT = target(sw, sh);
    simTexel.set(1 / sw, 1 / sh); dyeTexel.set(1 / dw, 1 / dh);
    for (const p of [vel, dye, prs]) for (const t of [p.read, p.write]) { renderer.setRenderTarget(t); renderer.clear(true, false, false); }
    if (old) {
      sim.copy.uniforms.src.value = old.vel.read.texture; run(sim.copy, vel.read);
      sim.copy.uniforms.src.value = old.dye.read.texture; run(sim.copy, dye.read);
      for (const p of [old.vel, old.dye]) { p.read.dispose(); p.write.dispose(); }
    }
    tier = next;
  }
  function freeTargets() {
    for (const p of [vel, dye, prs]) { p.read.dispose(); p.write.dispose(); }
    dvT.dispose(); curlT.dispose();
  }

  const prevTarget = renderer.getRenderTarget();
  const prevClear = renderer.getClearAlpha();
  renderer.setClearAlpha(0);
  allocate(tier);
  renderer.setClearAlpha(prevClear);
  // Բոլոր shader-ները պատրաստել նախապես, գլխավոր հոսքից դուրս (ծխի ցանցի մեջ նկարելու կարգով)
  const all = new Scene();
  for (const m of mats) { const mesh = new Mesh(quad.geometry, m); mesh.frustumCulled = false; all.add(mesh); }
  renderer.setRenderTarget(vel!.write);
  const ready = renderer.compileAsync(all, passCam).catch(() => undefined);
  renderer.setRenderTarget(prevTarget);

  // Ցուցադրման հարթություն։
  const group = new Group();
  group.position.copy(bottom);
  const display = new ShaderMaterial({
    vertexShader: displayVert, fragmentShader: displayFrag, transparent: true, depthWrite: false, side: DoubleSide, blending: NormalBlending,
    uniforms: { dye: u(null as Texture | null), texel: u(dyeTexel), opacity: u(1), base: u(0), calm: u(1) },
  });
  const planeGeo = new PlaneGeometry(width, height);
  planeGeo.translate(0, height / 2, 0);
  const plane = new Mesh(planeGeo, display);
  plane.frustumCulled = false;
  plane.renderOrder = 10;
  group.add(plane);

  // Կադրի ժամանակի չափում՝ որակը ինքնաբերաբար իջեցնելու համար։
  let ema = 1 / 60, watch = 0, raised = false, slowFor = 0, warmed = 0;
  const right = new Vector3(), local = new Vector3();
  // Ախտորոշման համար (կոնսոլում՝ __smokeInfo). որակի աստիճանը և կադրի միջին ժամանակը։
  const info = { tier, ema };
  (globalThis as { __smokeInfo?: unknown }).__smokeInfo = info;

  function update(t: number, dt: number, wind: number) {
    // Հարթությունը՝ միշտ դեպի տեսախցիկ (միայն ուղղահայաց առանցքով)։
    const dx = camera.position.x - group.position.x, dz = camera.position.z - group.position.z;
    group.rotation.y = Math.atan2(dx, dz);
    right.set(Math.cos(group.rotation.y), 0, -Math.sin(group.rotation.y));

    // Որակ. դանդաղ սարքի վրա իջեցնել, արագի վրա (մեկ անգամ) բարձրացնել։
    if (dt > 0) { ema += (dt - ema) * 0.05; watch += dt; }
    if (forced === undefined && watch > 1.5) {
      slowFor = ema > 1 / 42 ? slowFor + dt : 0;
      if (slowFor > 0.8 && tier > 0) { allocateSafe(tier - 1); slowFor = 0; watch = 0; }
      else if (!light && !raised && watch > 6 && ema < 1 / 57 && tier < TIERS.length - 1) { raised = true; allocateSafe(tier + 1); watch = 0; }
    }
    info.tier = tier; info.ema = ema

    const list = sources().slice(0, MAX_SOURCES);
    let base = 1;
    list.forEach((s, i) => {
      local.copy(s.at).sub(group.position);
      const x = local.dot(right) / width + 0.5, y = local.y / height;
      base = Math.min(base, y);
      // Շառավիղը՝ բարձրության մասով (բարակ սյուն)։
      srcU.value[i].set(x, y, s.radius / height, s.strength);
    });
    if (!list.length) base = 0;
    const h = Math.min(dt, MAX_DT);
    if (h <= 0) return;

    const prev = renderer.getRenderTarget();
    const prevAlpha = renderer.getClearAlpha();
    renderer.setClearAlpha(0);
    // Սկզբում ծուխը պիտի արդեն հոսի (մի քանի վայրկյան առաջ «վառված» խունկ). հաշվվում է մաս-մաս, առաջին կադրերի ընթացքում։
    for (let k = 0; k < WARM_STEPS[tier] && warmed < PREWARM * 30; k++, warmed++) step(t - PREWARM + warmed / 30, 1 / 30, 0, list.length, Math.max(0, base));
    const steps = Math.ceil(h / STEP[tier]), s = h / steps;
    for (let k = 0; k < steps; k++) step(t + k * s, s, wind, list.length, Math.max(0, base));
    renderer.setRenderTarget(prev);
    renderer.setClearAlpha(prevAlpha);
    display.uniforms.dye.value = dye.read.texture;
    display.uniforms.base.value = Math.max(0, base);
    display.uniforms.calm.value = calm;
  }

  function allocateSafe(next: number) {
    const prev = renderer.getRenderTarget();
    const oldPrs = prs, oldDv = dvT, oldCurl = curlT;
    allocate(next);
    for (const t of [oldPrs.read, oldPrs.write, oldDv, oldCurl]) t.dispose();
    renderer.setRenderTarget(prev);
  }

  function step(t: number, dt: number, wind: number, count: number, base: number) {
    const cfg = TIERS[tier];
    // 1) ուժեր
    sim.forces.uniforms.vel.value = vel.read.texture; sim.forces.uniforms.dye.value = dye.read.texture;
    sim.forces.uniforms.dt.value = dt; sim.forces.uniforms.time.value = t + seed; sim.forces.uniforms.count.value = count;
    sim.forces.uniforms.base.value = base; sim.forces.uniforms.calm.value = calm; sim.forces.uniforms.texel.value = simTexel;
    // մածուցիկությունը՝ ըստ ցանցի (մանր ցանցում՝ ավելի շատ քայլ, նույն արդյունքը)
    sim.forces.uniforms.visc.value = Math.min(0.45, VISC * TIERS[tier].sim / 80);
    run(sim.forces, vel.write); vel.swap();
    // 2) ոլորքներ
    sim.curl.uniforms.vel.value = vel.read.texture; sim.curl.uniforms.texel.value = simTexel; run(sim.curl, curlT);
    sim.vort.uniforms.vel.value = vel.read.texture; sim.vort.uniforms.curl.value = curlT.texture; sim.vort.uniforms.dt.value = dt;
    sim.vort.uniforms.texel.value = simTexel; sim.vort.uniforms.base.value = base; sim.vort.uniforms.calm.value = calm;
    run(sim.vort, vel.write); vel.swap();
    // 3) անսեղմելիություն (ճնշում)
    sim.div.uniforms.vel.value = vel.read.texture; sim.div.uniforms.texel.value = simTexel; run(sim.div, dvT);
    sim.scale.uniforms.src.value = prs.read.texture; sim.scale.uniforms.k.value = 0.8; run(sim.scale, prs.write); prs.swap();
    sim.pressure.uniforms.dv.value = dvT.texture; sim.pressure.uniforms.texel.value = simTexel;
    for (let i = 0; i < cfg.iters; i++) { sim.pressure.uniforms.p.value = prs.read.texture; run(sim.pressure, prs.write); prs.swap(); }
    sim.grad.uniforms.p.value = prs.read.texture; sim.grad.uniforms.vel.value = vel.read.texture; sim.grad.uniforms.texel.value = simTexel;
    run(sim.grad, vel.write); vel.swap();
    // 4) տեղափոխում. արագություն, հետո ծուխ (ծուխը դանդաղ ցրվում է, տաքությունը՝ ավելի արագ)
    sim.advect.uniforms.dt.value = dt; sim.advect.uniforms.amb.value = wind; sim.advect.uniforms.base.value = base;
    sim.advect.uniforms.vel.value = vel.read.texture; sim.advect.uniforms.src.value = vel.read.texture;
    (sim.advect.uniforms.decay.value as Vector4).set(1, 1, 1, 1);
    run(sim.advect, vel.write); vel.swap();
    sim.advect.uniforms.vel.value = vel.read.texture; sim.advect.uniforms.src.value = dye.read.texture;
    // Տաքությունը (g)՝ ավելի արագ է մարում, քան ծուխը (r)։
    (sim.advect.uniforms.decay.value as Vector4).set(Math.exp(-dt * 0.16), Math.exp(-dt * 0.7), 1, 1);
    run(sim.advect, dye.write); dye.swap();
    sim.emit.uniforms.dye.value = dye.read.texture; sim.emit.uniforms.dt.value = dt; sim.emit.uniforms.count.value = count;
    run(sim.emit, dye.write); dye.swap();
  }

  return {
    group,
    ready,
    /** Ծուխը դեռ լցվում է (սկզբի նախահաշվարկը չի ավարտվել)։ */
    filling: () => warmed < PREWARM * 30,
    update,
    dispose() {
      freeTargets();
      for (const m of mats) m.dispose();
      quad.geometry.dispose(); planeGeo.dispose(); display.dispose();
    },
  };
}

// Ինչ է անում այս ֆայլը. խնկի ծխի հեղուկի սիմուլյացիան վիդեոքարտի վրա. կանչում է models/smoke.ts-ը։
