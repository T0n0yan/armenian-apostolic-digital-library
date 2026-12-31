// Սկանի ամբողջ ընթացքը՝ նկարներ → կադրեր → 3D → GLB։ Միաժամանակ միայն մեկը, որ Mac-ը չծանրանա։
import { spawn } from "node:child_process";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { gather } from "./frames.mjs";
import { objFolderToGlb } from "./obj-to-glb.mjs";
import { readPath } from "./path.mjs";
import { native } from "./paths.mjs";
import { inside, media, Refuse, SPACES } from "./store.mjs";

/** Որակը՝ քանի նկար և ինչ մանրամասնություն։ */
const LEVELS = { fast: { limit: 60, detail: "preview" }, normal: { limit: 120, detail: "reduced" }, fine: { limit: 220, detail: "medium" } };
const LEAST = 12;
let job = null, stopper = null;

export const jobOf = (id) => (job?.id === id ? job : job?.busy ? { busy: true, other: true } : null);
/** Պատրաստ սկանը սպասում է ֆայլում, մինչև էջը վերցնի. էջը կարող էր փակ լինել։ */
const waiting = (id, space) => inside(id, "scan", `ready-${space}.json`);
export const ready = async (id) => (await Promise.all(SPACES.map((space) => readFile(waiting(id, space), "utf8").then((text) => ({ space, ...JSON.parse(text) })).catch(() => null)))).filter(Boolean);
export const taken = (id, space) => rm(waiting(id, space), { force: true });
export const stop = (id) => { if (job?.id === id && job.busy) stopper?.abort(); };

/** Շարժիչի սխալը՝ հասկանալի հայերենով և խորհրդով։ */
function explain(error) {
  const text = String(error?.message ?? error);
  if (error?.name === "AbortError" || text === "cancelled") return "Կանգնեցրիր։ Կարող ես նորից սկսել։";
  if (text === "few") return `Նկարները քիչ են։ Պետք է առնվազն ${LEAST} հստակ նկար կամ մեկ վիդեո։`;
  if (text === "unsupported") return "Այս Mac-ը նկարներից 3D հավաքել չի կարող։";
  if (/swiftc/u.test(text)) return "Mac-ի ծրագիրը չհավաքվեց։ Տերմինալում պետք է մեկ անգամ՝ xcode-select --install";
  if (/ffmpeg|ffprobe|ENOENT/u.test(text)) return "Վիդեոն չբացվեց։ Փորձիր ուրիշ վիդեո կամ նկարներ։";
  return "Նկարներն իրար չկապվեցին։ Նկարիր ավելի դանդաղ, որ ամեն կադրում նախորդի մեծ մասը երևա։";
}

function engine(input, output, level, space, ordered, signal, onEvent) {
  return native("scan").then((bin) => new Promise((resolve, reject) => {
    const child = spawn(bin, [input, output, level.detail, space === "in" ? "high" : "normal", ordered ? "sequential" : "unordered"], { signal, stdio: ["pipe", "pipe", "ignore"] });
    let failed = null, done = false;
    createInterface({ input: child.stdout }).on("line", (line) => {
      let event; try { event = JSON.parse(line); } catch { return; }
      if (event.error) failed = event.error; else if (event.done) done = true; else onEvent(event, (answer) => child.stdin.write(`${JSON.stringify(answer)}\n`));
    });
    child.stdin.on("error", () => undefined); // կանգնեցնելիս խողովակը փակվում է
    child.on("error", reject);
    child.on("close", () => (done && !failed ? resolve() : reject(new Error(failed ?? "engine"))));
  }));
}

export async function start(id, space, quality) {
  if (job?.busy) throw new Refuse(409, "Հիմա ուրիշ սկան է հավաքվում. սպասիր, մինչև վերջանա");
  const level = LEVELS[quality] ?? LEVELS.normal, items = (await media(id)).filter((item) => item.space === space);
  if (!items.length) throw new Refuse(400, "Նախ գցիր վիդեո կամ նկարներ");
  const mine = job = { id, space, busy: true, stage: "frames", part: 0, since: Date.now() };
  stopper = new AbortController();
  const signal = stopper.signal, work = inside(id, "scan", `${space}-work`), frames = join(work, "frames"), raw = join(work, "raw");
  void (async () => {
    try {
      const mix = await gather(items.map((item) => ({ ...item, path: inside(id, "media", space, item.name) })), frames, level.limit, (part) => { mine.part = part; }, signal);
      mine.photos = (await readdir(frames)).filter((name) => !name.startsWith(".")).length;
      if (mine.photos < LEAST) throw new Error("few");
      Object.assign(mine, { stage: "build", part: 0 });
      await rm(raw, { recursive: true, force: true });
      await mkdir(raw, { recursive: true });
      let cameras = [], path = readPath([]);
      await engine(frames, raw, level, space, mix.videos === 1 && !mix.photos, signal, (event, reply) => {
        if (event.progress !== undefined) mine.part = event.progress;
        if (event.cameras) { cameras = event.cameras; path = readPath(cameras); reply((space === "out" && path.box) || {}); }
      });
      Object.assign(mine, { stage: "pack", part: 0.99 });
      const temp = join(work, "scan.glb"), faces = await objFolderToGlb(raw, temp);
      const name = `${space}-${Date.now()}.glb`, { gap } = path, up = space === "out" && path.box ? [0, 1, 0] : path.up; // տուփով հավաքածը շարժիչն արդեն ուղիղ է տալիս
      await rename(temp, inside(id, "scan", name));
      await writeFile(waiting(id, space), JSON.stringify({ file: `scan/${name}`, faces, photos: mine.photos, used: cameras.length, up, gap: space === "out" ? gap : 0 }));
      Object.assign(mine, { busy: false, stage: "done", part: 1 });
    } catch (error) {
      console.error("[scan]", error);
      Object.assign(mine, { busy: false, stage: "error", error: explain(error) });
    } finally { await rm(work, { recursive: true, force: true }).catch(() => undefined); }
  })();
  return mine;
}

// Ինչ է անում այս ֆայլը. վարում է սկանը և ասում ընթացքը. կանչում է api.mjs-ը։
