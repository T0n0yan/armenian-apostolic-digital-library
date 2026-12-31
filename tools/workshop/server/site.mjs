// Էջի ֆայլերը (հավաքված web/) և /api/-ն՝ մեկ տեղում. նույնն է Mac-ի և հեռախոսի համար։
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { api, cover } from "./api.mjs";
import { HOME } from "./paths.mjs";

export const DIST = join(HOME, "dist");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".glb": "model/gltf-binary" };
const CSP = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob:; connect-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'";

export async function site(req, res, local) {
  const url = new URL(req.url, "http://workshop");
  if (url.pathname.startsWith("/api/")) return api(req, res, url, local);
  if (url.pathname.startsWith("/cover/")) return cover(res, url.pathname.slice(7)).catch(() => res.destroy());
  const path = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname), full = resolve(DIST, `.${path}`);
  try {
    if (!full.startsWith(DIST + sep)) throw new Error("outside");
    const data = await readFile(full);
    res.writeHead(200, { "content-type": TYPES[extname(full)] ?? "application/octet-stream", "cache-control": path.startsWith("/assets/") ? "max-age=31536000, immutable" : "no-cache", "content-security-policy": CSP, "referrer-policy": "no-referrer", "x-content-type-options": "nosniff" });
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
}

// Ինչ է անում այս ֆայլը. տալիս է էջի ֆայլերը և /api/-ն. կանչում են start.mjs-ը և phone.mjs-ը։
