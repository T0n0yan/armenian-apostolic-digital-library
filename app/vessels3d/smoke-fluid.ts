// Խնկի ծուխ՝ հեղուկի իսկական սիմուլյացիա վիդեոքարտի վրա (Navier–Stokes, «stable fluids»)։
// Ծուխը հաշվվում է ուղղահայաց հարթության վրա, որը պտտվում է միայն ուղղահայաց առանցքի շուրջը՝
// միշտ դեմքով դեպի տեսախցիկ։ Ամեն խնկահատիկ իր տաք սյունն է տալիս. սյուները բարձրանում են,
// ոլորվում, իրար փաթաթվում և վերևում լայնանում են մետաքսե շարֆի պես։
// Որակը (ցանցի չափը) ընտրվում է սարքից և իջնում է, եթե կադրերը դանդաղում են։
import {
  ClampToEdgeWrapping, DoubleSide, Group, HalfFloatType, LinearFilter, Mesh, NormalBlending, OrthographicCamera, PlaneGeometry,
  RGBAFormat, Scene, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget, type Camera, type Texture, type WebGLRenderer,
} from "three";

/** Ծխի աղբյուր. դիրքը, ուժը (0–1+) և սյան շառավիղը աշխարհի միավորով։ */
export type SmokeSource = { at: Vector3; strength: number; radius: number };
export type FluidSmoke = { group: Group; update: (t: number, dt: number, wind: number) => void; dispose: () => void };

const MAX_SOURCES = 12;
/** Մեկ կադրի առավելագույն քայլը (վրկ). փորձարկման դանդաղ բրաուզերում՝ ավելի մեծ։ */
const MAX_DT = (globalThis as { __smokeMaxDt?: number }).__smokeMaxDt ?? 1 / 30;
/** Սկզբում այսքան վայրկյան ծուխը նախապես հաշվվում է։ */
/** Մածուցիկություն (0–1). ավելի մեծ՝ ավելի հարթ, մետաքսանման ծալքեր։ */
const VISC = 0.3;
/** Ոլորքների ուժը։ */
const EPS = 3;
const PREWARM = 3;
/** Որակի աստիճաններ. ցանցի բարձրությունը (բջիջ), ծխի նկարի բարձրությունը (պիքսել), ճնշման իտերացիաներ։ */
// Շարժման ցանցը միտումնավոր խոշոր է բոլոր աստիճաններում. այդպես ծալքերը մեծ ու սահուն են (մետաքսի պես),
// իսկ բարձր որակը տալիս է ծխի նկարի մաքրությունը (բարակ եզրեր) և ավելի ճշգրիտ ճնշում։
const TIERS = [
  { sim: 64, dye: 384, iters: 12 },
  { sim: 80, dye: 640, iters: 18 },
  { sim: 96, dye: 1024, iters: 24 },
];

const vert = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// Հարևան բջիջներ (L, R, B, T)
const nb = `uniform vec2 texel; vec2 L() { return vUv - vec2(texel.x, 0.0); } vec2 R() { return vUv + vec2(texel.x, 0.0); }
  vec2 B() { return vUv - vec2(0.0, texel.y); } vec2 T() { return vUv + vec2(0.0, texel.y); }`;

const FRAG = {
  // Տեղափոխում (semi-Lagrangian)։ Արագությունը՝ հարթության բարձրության միավորով/վրկ։
  advect: `varying vec2 vUv; uniform sampler2D vel; uniform sampler2D src; uniform float dt; uniform float aspect; uniform vec4 decay; uniform float amb; uniform float base;
    void main() {
      // Քամին՝ անցնող օդի հոսք (չի պահվում ծխի սեփական շարժման մեջ, դրա համար դադարելուն պես անցնում է)։
      vec2 v = texture2D(vel, vUv).xy + vec2(amb * (0.3 + 0.7 * smoothstep(base, base + 0.5, vUv.y)), 0.0);
      vec2 p = vUv - dt * v * vec2(1.0 / aspect, 1.0);
      vec4 s = texture2D(src, p);
      gl_FragColor = s * decay;
    }`,
  // Ուժեր. լողունակություն (տաքություն), աղբյուրներ, փոքր անկանոն հրումներ։
  forces: `varying vec2 vUv; uniform sampler2D vel; uniform sampler2D dye; uniform float dt; uniform float aspect; uniform float time;
    uniform vec4 src[${MAX_SOURCES}]; uniform int count; uniform float buoy; uniform float rise; uniform float base; uniform float calm;
    float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y) * 2.0 - 1.0; }
    uniform vec2 texel; uniform float visc;
    void main() {
      vec2 v = texture2D(vel, vUv).xy;
      // Մածուցիկություն. մանր պտույտները հարթվում են, մնում են մեծ, սահուն ծալքերը (մետաքսի պես)։
      vec2 avg = 0.25 * (texture2D(vel, vUv + vec2(texel.x, 0.0)).xy + texture2D(vel, vUv - vec2(texel.x, 0.0)).xy
        + texture2D(vel, vUv + vec2(0.0, texel.y)).xy + texture2D(vel, vUv - vec2(0.0, texel.y)).xy);
      v = mix(v, avg, visc);
      vec4 d = texture2D(dye, vUv);
      vec2 q = vec2(vUv.x * aspect, vUv.y);
      // Տաք օդը բարձրանում է, ծխի ծանրությունը՝ մի փոքր իջեցնում։
      v.y += dt * (buoy * d.g - 0.06 * d.r);
      float up = smoothstep(base + 0.05 * calm, base + 0.42 * calm, vUv.y);
      for (int i = 0; i < ${MAX_SOURCES}; i++) {
        if (i >= count) break;
        vec2 c = vec2(src[i].x * aspect, src[i].y);
        vec2 dd = q - c;
        // Աղբյուրից վեր՝ նեղ, ուղղաձիգ շիթ (բարակ սյուն)։
        float r = src[i].z;
        float g = exp(-(dd.x * dd.x) / (r * r) - (dd.y * dd.y) / (9.0 * r * r));
        float sway = 0.05 * n(vec2(time * 0.7, float(i) * 7.3)) + 0.025 * n(vec2(time * 2.3, float(i) * 3.1));
        v = mix(v, vec2(sway, rise * src[i].w), clamp(g * 0.85, 0.0, 1.0));
      }
      // Օդի մեղմ, դանդաղ փոփոխվող շարժում. ներքևում՝ գրեթե չկա (սյունը ուղիղ է), վերևում՝ ավելի։
      float nx = n(q * 3.0 + vec2(time * 0.17, -time * 0.4)) + 0.35 * n(q * 7.0 + vec2(-time * 0.3, time * 0.27));
      float ny = n(q * 3.0 + vec2(17.0 - time * 0.13, time * 0.25));
      // Միայն ծխի մեջ և շուրջը (սենյակի օդը գրեթե անշարժ է). սա է սյունը «կոտրում» ծալքերի։
      float near = 0.04 + min(d.r * 2.0 + d.g, 1.0);
      v += dt * up * near * vec2(nx * 0.45, ny * 0.14);
      v *= 1.0 / (1.0 + dt * 0.35);
      float sp = length(v); if (sp > 1.5) v *= 1.5 / sp; // անվտանգություն. երբեք չպայթի
      gl_FragColor = vec4(v, 0.0, 1.0);
    }`,
  // Ծուխ և տաքություն աղբյուրներից (ծխի նկարի չափով)։
  emit: `varying vec2 vUv; uniform sampler2D dye; uniform float dt; uniform float aspect; uniform vec4 src[${MAX_SOURCES}]; uniform int count;
    void main() {
      vec4 d = texture2D(dye, vUv);
      vec2 q = vec2(vUv.x * aspect, vUv.y);
      for (int i = 0; i < ${MAX_SOURCES}; i++) {
        if (i >= count) break;
        vec2 dd = q - vec2(src[i].x * aspect, src[i].y);
        float r = src[i].z * 0.55;
        float g = exp(-dot(dd, dd) / (r * r));
        d.r += dt * g * 9.0 * src[i].w;
        d.g += dt * g * 7.0 * src[i].w;
      }
      d.r = min(d.r, 2.5); d.g = min(d.g, 2.0);
      gl_FragColor = d;
    }`,
  curl: `varying vec2 vUv; uniform sampler2D vel; ${nb}
    void main() { float c = texture2D(vel, R()).y - texture2D(vel, L()).y - texture2D(vel, T()).x + texture2D(vel, B()).x;
      gl_FragColor = vec4(0.5 * c / texel.y, 0.0, 0.0, 1.0); }`,
  // Պտտահողմերի պահպանում (vorticity confinement)՝ ոլորքներ. ներքևում թույլ, որ սյունը սկզբում հանգիստ լինի։
  vort: `varying vec2 vUv; uniform sampler2D vel; uniform sampler2D curl; uniform float dt; uniform float eps; uniform float base; uniform float calm; ${nb}
    void main() {
      float cl = texture2D(curl, L()).x, cr = texture2D(curl, R()).x, cb = texture2D(curl, B()).x, ct = texture2D(curl, T()).x, c = texture2D(curl, vUv).x;
      vec2 f = 0.5 * vec2(abs(ct) - abs(cb), abs(cr) - abs(cl));
      f /= length(f) + 1e-5;
      f *= eps * c * vec2(1.0, -1.0) * texel.y * smoothstep(base + 0.06 * calm, base + 0.36 * calm, vUv.y);
      vec2 v = texture2D(vel, vUv).xy + dt * f;
      gl_FragColor = vec4(v, 0.0, 1.0);
    }`,
  div: `varying vec2 vUv; uniform sampler2D vel; ${nb}
    void main() {
      float l = texture2D(vel, L()).x, r = texture2D(vel, R()).x, b = texture2D(vel, B()).y, t = texture2D(vel, T()).y;
      vec2 c = texture2D(vel, vUv).xy;
      if (B().y < 0.0) b = -c.y; // ներքևը՝ պատ, կողքերն ու վերևը՝ բաց
      gl_FragColor = vec4(0.5 * (r - l + t - b) / texel.y, 0.0, 0.0, 1.0);
    }`,
  pressure: `varying vec2 vUv; uniform sampler2D p; uniform sampler2D dv; ${nb}
    void main() {
      float l = texture2D(p, L()).x, r = texture2D(p, R()).x, b = texture2D(p, B()).x, t = texture2D(p, T()).x;
      if (T().y > 1.0) t = 0.0; if (L().x < 0.0) l = 0.0; if (R().x > 1.0) r = 0.0; // բաց եզրեր
      float pr = (l + r + b + t - texture2D(dv, vUv).x * texel.y * texel.y) * 0.25;
      gl_FragColor = vec4(pr, 0.0, 0.0, 1.0);
    }`,
  grad: `varying vec2 vUv; uniform sampler2D p; uniform sampler2D vel; ${nb}
    void main() {
      float l = texture2D(p, L()).x, r = texture2D(p, R()).x, b = texture2D(p, B()).x, t = texture2D(p, T()).x;
      if (T().y > 1.0) t = 0.0; if (L().x < 0.0) l = 0.0; if (R().x > 1.0) r = 0.0;
      vec2 v = texture2D(vel, vUv).xy - 0.5 * vec2(r - l, t - b) / texel.y;
      gl_FragColor = vec4(v, 0.0, 1.0);
    }`,
  scale: `varying vec2 vUv; uniform sampler2D src; uniform float k; void main() { gl_FragColor = texture2D(src, vUv) * k; }`,
  copy: `varying vec2 vUv; uniform sampler2D src; void main() { gl_FragColor = texture2D(src, vUv); }`,
};

// Ցուցադրում. թանձր տեղերը՝ կիսաթափանցիկ, եզրերը (ծալքերը)՝ ավելի պայծառ, ինչպես մետաքս լույսի դեմ։
const displayVert = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const displayFrag = `varying vec2 vUv; uniform sampler2D dye; uniform vec2 texel; uniform float opacity; uniform float base; uniform float calm;
  void main() {
    float d = texture2D(dye, vUv).r;
    float l = texture2D(dye, vUv - vec2(texel.x, 0.0)).r, r = texture2D(dye, vUv + vec2(texel.x, 0.0)).r;
    float b = texture2D(dye, vUv - vec2(0.0, texel.y)).r, t = texture2D(dye, vUv + vec2(0.0, texel.y)).r;
    vec2 g = vec2(r - l, t - b);
    // Ներքևի ուղիղ սյունը՝ փափուկ, առանց եզրի ընդգծման (այլապես խողովակի պես է), ծալքերում՝ ընդգծված։
    float edge = length(g) * 6.0 * smoothstep(base + 0.04 * calm, base + 0.3 * calm, vUv.y);
    // Մշուշոտ «վարագույր»՝ մոտակա ծխի միջինը (ծալքի ներսը թափանցիկ է, բայց ոչ դատարկ)։
    vec2 o = texel * 5.0;
    float veil = 0.25 * (texture2D(dye, vUv + vec2(o.x, o.y)).r + texture2D(dye, vUv + vec2(-o.x, o.y)).r
      + texture2D(dye, vUv + vec2(o.x, -o.y)).r + texture2D(dye, vUv - o).r);
    float body = 1.0 - exp(-max(d - 0.015, 0.0) * 2.4);
    // Թանձր տեղում (ներքևի սյունը)՝ ամբողջը սպիտակ, եզրի ընդգծումը՝ միայն բարակ, ծալված տեղերում։
    float a = clamp(body * 0.72 + (1.0 - exp(-veil * 1.5)) * 0.16 + edge * 0.55 * smoothstep(0.0, 0.12, d) * (1.0 - body * 0.85), 0.0, 1.0);
    // Կեղծ նորմալ՝ ծալքերի լույս ու ստվեր (լույսը վերևից-ձախից)։
    vec3 nrm = normalize(vec3(-g * 9.0, 1.0));
    float lit = mix(0.8 + 0.3 * dot(nrm, normalize(vec3(-0.4, 0.55, 0.75))), 1.0, body);
    vec3 col = mix(vec3(0.72, 0.74, 0.79), vec3(0.97, 0.97, 0.99), clamp(0.45 + edge * 1.4 + body, 0.0, 1.0)) * lit;
    // Հարթության եզրերը երբեք չերևան։
    float fade = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x) * smoothstep(1.0, 0.8, vUv.y);
    a *= fade * opacity;
    if (a < 0.002) discard;
    gl_FragColor = vec4(col, a);
  }`;

/** Արդյոք սարքը կարող է նկարել half-float տեքստուրաների մեջ (առանց դրա՝ հին ծուխը)։ */
export function fluidSupported(renderer: WebGLRenderer) {
  return renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
}

/**
 * @param bottom ծխի հարթության ներքևի կենտրոնը (աշխարհում)
 * @param width, height հարթության չափերը
 * @param sources ամեն կադրում՝ խնկահատիկների դիրքերը և ուժը
 * @param calm ներքևի հանգիստ (ուղիղ) սյան երկարությունը. 1՝ խնկաման, փոքրը՝ ավելի շուտ է ոլորվում (բուրվառ)
 */
export function createFluidSmoke(renderer: WebGLRenderer, camera: Camera, bottom: Vector3, width: number, height: number, sources: () => SmokeSource[], calm = 1): FluidSmoke {
  const aspect = width / height;
  // Ամեն բացման ժամանակ՝ այլ ձև (ծուխը երբեք չի կրկնվում)։
  const seed = Math.random() * 1000;
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  const forced = (globalThis as { __smokeTier?: number }).__smokeTier;
  let tier = forced ?? (coarse ? 1 : 2);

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
  let ema = 1 / 60, watch = 0, raised = false, slowFor = 0, warmed = false;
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
      else if (!raised && watch > 6 && ema < 1 / 57 && tier < TIERS.length - 1) { raised = true; allocateSafe(tier + 1); watch = 0; }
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
    // Առաջին կադրում՝ ծուխն արդեն հոսում է (մի քանի վայրկյան առաջ «վառված» խունկ)։
    if (!warmed) {
      warmed = true;
      for (let k = 0; k < PREWARM * 30; k++) step(t - PREWARM + k / 30, 1 / 30, 0, list.length, Math.max(0, base));
    }
    const steps = Math.ceil(h / (1 / 45)), s = h / steps;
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
    update,
    dispose() {
      freeTargets();
      for (const m of mats) m.dispose();
      quad.geometry.dispose(); planeGeo.dispose(); display.dispose();
    },
  };
}
