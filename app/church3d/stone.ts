/** Քարաշարի (պատ) և սալածածկի (տանիք) նկարը՝ բաց գույնով. իսկական գույնը տալիս է մոդելը։ */
export function drawStone(kind: "wall" | "roof") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  // Նույն նկարը ամեն անգամ՝ պարզ կեղծ պատահական թվերով
  let seed = kind === "wall" ? 7 : 19;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rows = kind === "wall" ? 8 : 10;
  const tall = 512 / rows;
  ctx.fillStyle = kind === "wall" ? "#b9ada4" : "#a49a94";
  ctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < rows; row++) {
    const count = kind === "wall" ? 4 : 8;
    const wide = 512 / count;
    const shift = row % 2 ? wide / 2 : 0;
    for (let k = 0; k < count; k++) {
      const light = 222 + next() * 33, warm = next() * 10;
      const style = `rgb(${light} ${light - warm} ${light - warm * 1.6})`;
      const gap = kind === "wall" ? 1.6 : 2.4;
      for (const x of [k * wide + shift, k * wide + shift - 512]) {
        ctx.fillStyle = style;
        ctx.fillRect(x + gap / 2, row * tall + gap / 2, wide - gap, tall - gap);
      }
    }
  }
  for (let k = 0; k < 2600; k++) {
    ctx.fillStyle = next() > 0.5 ? "rgb(255 255 255 / 7%)" : "rgb(60 30 10 / 8%)";
    const size = 1 + next() * 5;
    ctx.fillRect(next() * 512, next() * 512, size, size);
  }
  return canvas;
}

// Ինչ է անում այս ֆայլը. նկարում է քարաշարի հյուսվածքը եկեղեցիների մոդելների համար. կանչում է types-viewer.ts-ը։
