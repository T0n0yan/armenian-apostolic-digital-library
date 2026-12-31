// Վիդեոյից ընտրում է հստակ կադրերը. շարժումից լղոզվածները սկանին միայն խանգարում են։
import { copyFile, mkdir, rename, rm } from "node:fs/promises";
import { extname, join } from "node:path";
import { FFMPEG, FFPROBE, run } from "./paths.mjs";

const TRY = 3, W = 320, H = 180;

/** Կադրի հստակությունը՝ որքան շատ են կտրուկ եզրերը (Լապլասի տարբերության ցրվածքը)։ */
export function sharpness(gray, start, w = W, h = H) {
  let sum = 0, square = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = start + y * w + x;
    const v = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
    sum += v; square += v * v;
  }
  const n = (w - 2) * (h - 2);
  return square / n - (sum / n) ** 2;
}

async function lengthOf(file) {
  const { stdout } = await run(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]);
  return Number(stdout.trim()) || 0;
}

/** Մեկ վիդեո → `want` հստակ կադր՝ հավասար բաշխված. ամեն կտորից վերցվում է ամենահստակը։ */
async function fromVideo(file, target, prefix, want, length, signal) {
  const temp = join(target, `.${prefix}`);
  await mkdir(temp, { recursive: true });
  const rate = Math.min(30, (want * TRY) / Math.max(length, 0.5));
  const { stdout: gray } = await run(FFMPEG, ["-v", "error", "-i", file, "-filter_complex", `[0:v]fps=${rate.toFixed(4)},split[a][b];[a]scale='min(3840,iw)':-2[big];[b]scale=${W}:${H},format=gray[small]`,
    "-map", "[big]", "-q:v", "2", join(temp, "%06d.jpg"), "-map", "[small]", "-f", "rawvideo", "-"], { encoding: "buffer", maxBuffer: 1024 ** 3, signal });
  const count = Math.floor(gray.length / (W * H));
  for (let from = 0; from < count; from += TRY) {
    let best = from, top = -1;
    for (let k = from; k < Math.min(count, from + TRY); k++) { const value = sharpness(gray, k * W * H); if (value > top) [best, top] = [k, value]; }
    await rename(join(temp, `${String(best + 1).padStart(6, "0")}.jpg`), join(target, `${prefix}-${String(from).padStart(6, "0")}.jpg`)).catch(() => undefined);
  }
  await rm(temp, { recursive: true, force: true });
}

/** Բոլոր նկարներն ու վիդեոները → մեկ թղթապանակ նկարներով։ Կադրերը վիդեոների միջև բաժանվում են ըստ տևողության։ */
export async function gather(items, target, limit, onStep, signal) {
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  const videos = items.filter((item) => item.kind === "video"), photos = items.filter((item) => item.kind === "photo");
  for (const [k, { path }] of photos.entries()) await copyFile(path, join(target, `p${String(k).padStart(4, "0")}${extname(path).toLowerCase()}`));
  const lengths = await Promise.all(videos.map(({ path }) => lengthOf(path)));
  const whole = lengths.reduce((a, b) => a + b, 0), left = Math.max(videos.length * 12, limit - photos.length);
  for (const [k, { path }] of videos.entries()) {
    onStep(k / videos.length);
    await fromVideo(path, target, `v${k}`, Math.max(12, Math.round((left * lengths[k]) / Math.max(whole, 0.1))), lengths[k], signal);
  }
  onStep(1);
  return { photos: photos.length, videos: videos.length };
}

// Ինչ է անում այս ֆայլը. նկարներից ու վիդեոներից պատրաստում է սկանի նկարները. կանչում է scan.mjs-ը։
