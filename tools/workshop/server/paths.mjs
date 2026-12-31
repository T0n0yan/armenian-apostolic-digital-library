// Որտեղ է պահվում ամեն ինչ։ Եկեղեցիները կոդի թղթապանակում չեն. ճյուղը ջնջելիս չեն կորչի։
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

export const run = promisify(execFile);
export const HOME = dirname(dirname(fileURLToPath(import.meta.url)));
export const DATA = process.env.WORKSHOP_DATA || join(homedir(), "Documents", "Եկեղեցիների արհեստանոց");
export const CHURCHES = join(DATA, "Եկեղեցիներ");
export const TRASH = join(DATA, "Ջնջվածներ");
const CACHE = join(homedir(), "Library", "Caches", "church-workshop");

const find = (name) => ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"].map((dir) => join(dir, name)).find(existsSync) ?? name;
export const FFMPEG = find("ffmpeg"), FFPROBE = find("ffprobe");

/** Mac-ի ծրագիրը (native/<name>.swift)՝ հավաքված. նորից հավաքվում է միայն, երբ կոդը փոխվել է։ */
export async function native(name) {
  const source = join(HOME, "native", `${name}.swift`), target = join(CACHE, name);
  const fresh = existsSync(target) && (await stat(target)).mtimeMs > (await stat(source)).mtimeMs;
  if (!fresh) {
    await mkdir(CACHE, { recursive: true });
    await run("/usr/bin/swiftc", ["-O", ...(name === "scan" ? ["-parse-as-library"] : []), source, "-o", target], { timeout: 180_000 });
  }
  return target;
}

// Ինչ է անում այս ֆայլը. պահում է թղթապանակների հասցեները և Mac-ի ծրագրերը հավաքելը. կանչում են server/-ի մյուս ֆայլերը։
