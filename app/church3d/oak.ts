// Կաղնու փայտի երակները՝ դռների համար (Նարեկացի, Արմավիր)։

/** Նկարի մեկ կտորը (մետր). կողք կողքի և իրար վրա շարունակվում է առանց կարի։ */
export const OAK_SIZE = 0.6;

/** Բաց գույնով ուղղաձիգ երակներ. իսկական գույնը տալիս է մոդելը։ */
export function drawOak(ctx: CanvasRenderingContext2D, full: number, next: () => number) {
  ctx.fillStyle = "#e9ddcd";
  ctx.fillRect(0, 0, full, full);
  // Երկար ալիքաձև երակներ. մեջտեղում ավելի են թեքվում
  for (let i = 0; i < 120; i++) {
    const x = (i + next()) * full / 120, wave = full * (0.004 + 0.02 * Math.exp(-(((x / full - 0.5) * 5) ** 2))), turn = next() * 0.8;
    ctx.lineWidth = 0.8 + next() * 2.4;
    ctx.strokeStyle = next() > 0.25 ? `rgb(96 58 26 / ${8 + next() * 22}%)` : "rgb(255 246 230 / 30%)";
    for (const side of [-full, 0, full]) {
      ctx.beginPath();
      for (let k = 0; k <= 32; k++) {
        const a = k / 32 * Math.PI * 2;
        ctx.lineTo(x + side + wave * (Math.sin(a + turn) + 0.4 * Math.sin(2 * a + i * 0.12)), k / 32 * full);
      }
      ctx.stroke();
    }
  }
  // Մանր ծակոտիներ՝ կարճ մուգ գծիկներ
  for (let i = 0; i < full * 7; i++) {
    ctx.fillStyle = `rgb(70 38 14 / ${8 + next() * 20}%)`;
    ctx.fillRect(next() * full, next() * full, 1 + next(), 4 + next() * full * 0.03);
  }
}

// Ինչ է անում այս ֆայլը. նկարում է կաղնու փայտը. կանչում է stone.ts-ը։
