/** Content-Security-Policy. inline boot-script-ը թույլատրվում է միայն իր հաշով, script-ը՝ միայն մեր և Telegram-ի։ */
function contentSecurityPolicy(env: Env) {
  const media = ((env as unknown as { MEDIA_BASE_URL?: string }).MEDIA_BASE_URL ?? "").trim();
  const mediaSrc = media ? ` ${media}` : "";
  // Անձնական չատի socket-ը (Safari-ի որոշ տարբերակներ 'self'-ով wss չեն թույլատրում)։
  const home = ((env as unknown as { PUBLIC_URL?: string }).PUBLIC_URL ?? "").trim();
  const socketSrc = /^https:\/\//u.test(home) ? ` wss://${new URL(home).host}` : "";
  return [
    "default-src 'self'",
    // 'unsafe-inline'. էջերը edge cache-ում ընդհանուր են, ուստի ամեն հարցման nonce հնարավոր չէ, իսկ
    // React Router-ի տվյալների script-ը ամեն էջում տարբեր է (հաշով չի ծածկվում)։ Ներարկված script-ի
    // տվյալների արտահոսքը փակ է connect-src/img-src/form-action կանոններով։
    // static.cloudflareinsights.com / cloudflareinsights.com՝ Cloudflare Web Analytics (անանուն, առանց cookie)։
    "script-src 'self' 'unsafe-inline' https://telegram.org https://static.cloudflareinsights.com 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${mediaSrc} https://tiles.openfreemap.org`,
    "font-src 'self' data:",
    `connect-src 'self'${socketSrc}${mediaSrc} https://tiles.openfreemap.org https://api.github.com https://cloudflareinsights.com`,
    "worker-src 'self' blob:",
    `media-src 'self' blob:${mediaSrc}`,
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self' https://web.telegram.org https://*.telegram.org",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** Security headers on every response. Telegram Web shows the Mini App in a frame, so only it may frame the site. */
export function secure(response: Response, env: Env) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(self), payment=(), usb=(), geolocation=(self)");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  headers.set("Content-Security-Policy", contentSecurityPolicy(env));
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

// Ինչ է անում այս ֆայլը. անվտանգության գլխագրերը ամեն պատասխանի վրա (CSP, HSTS, ով կարող է կայքը frame-ում ցույց տալ)։
// Կանչում է workers/app.ts-ը։
