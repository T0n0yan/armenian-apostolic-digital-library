/** Միաժամանակ ամենաշատը քանի խնկահատիկ է ծուխ տալիս։ */
export const MAX_SOURCES = 12;

export const vert = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
// Հարևան բջիջներ (L, R, B, T)
const nb = `uniform vec2 texel; vec2 L() { return vUv - vec2(texel.x, 0.0); } vec2 R() { return vUv + vec2(texel.x, 0.0); }
  vec2 B() { return vUv - vec2(0.0, texel.y); } vec2 T() { return vUv + vec2(0.0, texel.y); }`;

export const FRAG = {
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
export const displayVert = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const displayFrag = `varying vec2 vUv; uniform sampler2D dye; uniform vec2 texel; uniform float opacity; uniform float base; uniform float calm;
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

// Ինչ է անում այս ֆայլը. ծխի սիմուլյացիայի GPU ծրագրերը (shader). օգտագործում է smoke-fluid.ts-ը։
