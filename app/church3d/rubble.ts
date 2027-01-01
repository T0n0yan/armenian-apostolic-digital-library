/** Կոպիտ բազալտե շարվածք՝ բաց շաղախի մեջ մուգ, անհավասար քարեր (Սևանավանք)։ Մոդելի գույնը շաղախինն է, քարերը նրանից մուգ են։ */
export function drawRubble(ctx: CanvasRenderingContext2D, full: number, next: () => number) {
  ctx.fillStyle = "#f4efe6";
  ctx.fillRect(0, 0, full, full);
  const rows = 30, tall = full / rows;
  for (let row = 0; row < rows; row++) {
    const count = 20 + Math.floor(next() * 5);
    const shift = next() * full;
    const sizes = Array.from({ length: count }, () => 0.6 + next() * 0.9);
    const scale = full / sizes.reduce((sum, size) => sum + size, 0);
    let x = shift;
    for (const size of sizes) {
      const wide = size * scale, gap = 4 + next() * 5, light = 66 + next() * 62, warm = next() > 0.82 ? 1.22 : 1;
      const high = tall - 5 - next() * 7, top = row * tall + 2 + next() * 4;
      ctx.fillStyle = `rgb(${light * warm} ${light} ${light * (warm > 1 ? 0.86 : 1.02)})`;
      for (const left of [x, x - full]) {
        ctx.beginPath();
        ctx.roundRect(left + gap / 2, top, wide - gap, high, 5 + next() * 3);
        ctx.fill();
      }
      x = (x + wide) % full;
    }
  }
}

// Ինչ է անում այս ֆայլը. նկարում է կոպիտ բազալտե պատի հյուսվածքը. կանչում է stone.ts-ը։
