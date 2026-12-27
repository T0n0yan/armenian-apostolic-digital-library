import type { Layout } from "./layout";
import { clamp } from "./motion";
import { wordOf } from "./scene";
import type { StageState } from "./state";

/** Սլայդերի HTML մասերը (տեքստեր, կետեր, անունների պատուհան), որոնք շարժվում են նկարների հետ նույն ժամացույցով։ */
export class PageParts {
  private texts: { node: HTMLElement; index: number; look: string }[] = [];
  private dots: HTMLElement[] = [];
  private list: { names: HTMLElement; dots: HTMLElement } | null = null;

  constructor(private host: HTMLElement) {}

  /** React-ը փոխեց HTML-ը. նորից գտնել մասերը։ */
  find() {
    this.texts = [...this.host.querySelectorAll<HTMLElement>("[data-slide]")].map((node) => ({ node, index: Number(node.dataset.slide), look: "?" }));
    this.dots = [...this.host.querySelectorAll<HTMLElement>("[data-dot]")];
    const [names, dots] = [".v3-names", ".v3-dots"].map((name) => this.host.querySelector<HTMLElement>(name));
    this.list = names && dots ? { names, dots } : null;
  }

  /** Միայն opacity և transform, ամեն տեքստը մեկ շերտ։ */
  apply(state: StageState, now: number) {
    for (const text of this.texts) {
      const { alpha, y } = wordOf(state, text.index, now);
      const look = alpha > 0.004 ? `${alpha.toFixed(3)}/${y.toFixed(2)}` : "";
      if (look === text.look) continue;
      text.look = look;
      const { style } = text.node;
      style.visibility = look ? "visible" : "hidden";
      style.opacity = !look || alpha === 1 ? "" : alpha.toFixed(3);
      style.transform = look && y ? `translateY(${y.toFixed(2)}px)` : "";
    }
    const { value } = state.spring("");
    this.dots.forEach((dot, index) => { dot.style.opacity = (0.3 + 0.7 * clamp(1 - Math.abs(index - value))).toFixed(2); });
    if (!this.list) return;
    const { names, dots } = this.list;
    const open = state.sheet > 0.004;
    names.style.visibility = open ? "visible" : "";
    names.style.opacity = open ? state.sheet.toFixed(3) : "";
    dots.style.opacity = open ? (1 - state.sheet).toFixed(3) : "";
  }
}

/** Չափերը CSS-ին, որ HTML-ն ու 3D-ն ճիշտ համընկնեն։ */
export function placeCss(page: HTMLElement, layout: Layout) {
  const { side, read, top, upright, hero, card, words, panel, dots, names, find, titles } = layout;
  const css = { "--side": side, "--ry": read.plain, "--rf": read.face, "--ra": read.art, "--tw": titles.page.width, "--size": titles.page.size, "--deck-size": titles.deck.size, "--head-end": top,
    "--ht": hero.title, "--hy": hero.top, "--hw": hero.width, "--hh": hero.height, "--cx": card.x, "--cy": card.y, "--cw": card.width, "--ch": card.height,
    "--wx": words.left, "--wy": words.top, "--ww": words.width, "--wh": words.height, "--text": words.text, "--button": words.button, "--act": words.act,
    "--gx": panel.left, "--gy": panel.top, "--gw": panel.width, "--gh": panel.height, "--round": panel.round, "--bite": panel.notch?.round ?? 0,
    "--dots": dots, "--nx": names.left, "--ny": names.top, "--nw": names.width, "--nh": names.height, "--fx": find.left, "--fy": find.top, "--fw": find.width, "--fh": find.height };
  for (const [name, value] of Object.entries(css)) page.style.setProperty(name, `${value}px`);
  page.dataset.upright = String(upright);
  page.toggleAttribute("data-roomy", layout.roomy);
}

// Ինչ է անում այս ֆայլը. շարժիչի հաշվածը դնում է HTML-ի վրա՝ սլայդերի տեքստերը, կետերը և CSS չափերը։
