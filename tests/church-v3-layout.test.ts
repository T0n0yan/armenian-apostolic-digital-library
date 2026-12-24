import assert from "node:assert/strict";
import test from "node:test";
import { cropOf, layoutFor, titleStyle } from "../app/church-v3/layout";
import { cardOn, planeMatrix } from "../app/church-v3/surface";

test("v3. ցանկի էջի նկարը եզրից եզր է, հեռախոսում չի կտրվում և վերնագիրը տակն է, համակարգչում քարտը ապակուն չի դիպչում", () => {
  for (const [w, h] of [[320, 568], [390, 844], [812, 375], [820, 1180], [1024, 700], [1280, 800], [1440, 900], [2560, 1080]]) {
    const layout = layoutFor(w, h);
    const { hero, wide, side, card, upright, find, names, top } = layout;
    const title = titleStyle(layout);
    assert.ok(hero.top === 0 && (h <= 520 && !upright ? Math.abs(hero.left + hero.width - w) < 0.01 : Math.abs(hero.left * 2 + hero.width - w) < 0.01), `${w}×${h} նկարը մեջտեղում է`);
    assert.ok(hero.title >= top + 8 && (upright ? hero.title > hero.top + hero.height * 0.94 && cropOf(hero).every((part) => part > 0.999) : hero.title < hero.height && (h <= 520 || cropOf(hero).every((part) => part > 0.88))), `${w}×${h} վերնագրի տեղը`);
    if (!upright) assert.ok(wide + title.width <= w - wide && title.size >= 20, `${w}×${h} վերնագիր ${title.size}`);
    if (!upright) {
      const xs = cardOn(layout, 0).corners.map(([x]) => x);
      assert.ok(Math.min(...xs) > layout.panel.left + layout.panel.width + 8, `${w}×${h} քարտը ապակու վրա չէ`);
      assert.ok(Math.abs(Math.max(...xs) - (w - Math.max(40, side))) < 1, `${w}×${h} քարտի աջ եզրը սյունակինն է`);
      assert.ok(card.height <= 440, `${w}×${h} թերթելը չի արագանում մեծ էկրանում`);
    }
    if (!upright) assert.ok(names.top >= 0 && names.top + names.height <= h && names.left > w / 2 - 60, `${w}×${h} անունների պատուհանը`);
    const { panel, words } = layout;
    if (find.height) assert.ok(find.top > words.top + words.height && find.top + find.height < panel.top + panel.height && find.left + find.width <= panel.left + panel.width && find.width > 190, `${w}×${h} որոնման դաշտը ապակու մեջ է`);
    // Մեկ կանոն (docs/DESIGN.md). ապակու կլորացումը = 16 + լուսանցքը, լուսանցքը բոլոր կողմերից նույնն է, դաշտը և կոճակները նույն բարձրության են
    const pad = words.left - panel.left;
    const near = (a: number, b: number) => Math.abs(a - b) < 0.01;
    assert.ok(near(panel.round, 16 + pad) && near(panel.left + panel.width - words.left - words.width, pad) && (!find.height || (find.height === words.act && near(panel.top + panel.height - find.top - find.height, pad))), `${w}×${h} կլորացումը`);
    // Հեռախոսում կտրվածքը մենյուի կոճակից (62px, site-nav.tsx) 8px հեռու է, որոնումն ու կոճակները դրանից նույն լուսանցքով են
    const edge = w < 960 ? 12 : 24;
    if (upright && panel.notch) {
      const cut = { x: panel.left + panel.width - panel.notch.size, y: panel.top + panel.height - panel.notch.size };
      assert.ok(near(cut.x, w - edge - 70) && near(cut.y, h - 12 - 70) && panel.notch.round === 39 && near(cut.x - find.left - find.width, pad) && near(cut.y - words.top - words.height, pad), `${w}×${h} կտրվածքը`);
    } else assert.ok(!upright, `${w}×${h} կտրվածք չկա`);
    assert.ok(panel.top > top && panel.top + panel.height <= h && panel.left >= 6 && titleStyle(layout, "deck").size >= 15.5, `${w}×${h} ապակին`);
  }
});

test("v3. Telegram-ի և հեռախոսի վերևի գոտին ցանկի էջի նկարը չի ծածկում", () => {
  const { hero, top } = layoutFor(390, 844, 16, 17 + 90);
  assert.ok(hero.top === 90 && hero.title > hero.top + hero.height * 0.94 && hero.fade.top > 0 && top < hero.top + hero.height / 3);
});

test("v3. թեք քարտը տեղավորվում է, հարևանների եզրերը զուգահեռ են, արանքը նույնն է", () => {
  for (const [w, h] of [[320, 568], [360, 600], [360, 800], [390, 844], [412, 915], [820, 1180], [812, 375], [1024, 700], [1440, 810], [1920, 1080]]) {
    const layout = layoutFor(w, h);
    const { card, panel, top, upright } = layout;
    const name = `${w}×${h}`;
    assert.ok(cropOf(card).every((part) => part > 0.4 && part <= 1.0001), `${name} նկարի կտրվածքը`);
    const now = cardOn(layout, 0).corners;
    const ys = now.map(([, y]) => y);
    const xs = now.map(([x]) => x);
    assert.ok(Math.min(...xs) >= 0 && Math.max(...xs) <= w, `${name} նկարը եզրերից դուրս չի գալիս`);
    if (upright) assert.ok(Math.min(...ys) > top - 24 && Math.max(...ys) < panel.top - 12, `${name} նկարը կոճակների և տեքստի արանքում է`);
    // Ամեն պահի (նաև շարժվելիս) երկու կողքի քարտերի արանքը ձախում և աջում գրեթե նույնն է, և իրար չեն ծածկում
    for (const at of [-1, -0.7, -0.5, -0.2, 0]) {
      const [upper, lower] = [cardOn(layout, at).corners, cardOn(layout, at + 1).corners];
      const [left, right] = [lower[0][1] - upper[3][1], lower[1][1] - upper[2][1]];
      assert.ok(left > 4 && right > 4 && Math.max(left, right) / Math.min(left, right) < 2.6, `${name}, ${at}. արանքը ${left.toFixed(1)} և ${right.toFixed(1)}`);
    }
    // Մատրիցը քարտի անկյունները դնում է հենց հաշված տեղերում
    const m = planeMatrix(layout, now);
    [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].forEach(([u, v], corner) => {
      const at = (row: number) => m[row] * u + m[3 + row] * v + m[6 + row];
      assert.ok(at(2) > 0 && Math.abs(((at(0) / at(2) + 1) * w) / 2 - now[corner][0]) < 0.05 && Math.abs(((1 - at(1) / at(2)) * h) / 2 - now[corner][1]) < 0.05, `${name} անկյունը`);
    });
  }
});

test("v3. հեռախոսում բաժինների անունները բացվում են տեքստի և վերևի կոճակների արանքում, մատի չափի տողերով", () => {
  for (const [w, h, rem] of [[320, 568, 16], [360, 600, 16], [360, 780, 20], [390, 664, 16], [412, 804, 14], [430, 932, 16], [820, 1180, 16]]) {
    const { names, dots, panel, top } = layoutFor(w, h, rem);
    const name = `${w}×${h}, տառը ${rem}`;
    assert.ok(names.top >= top && names.top + names.height <= panel.top - 11, `${name} պատուհանը տեքստը չի փակում`);
    assert.ok(names.left >= 0 && names.left + names.width <= w - 9, `${name} եզրերը`);
    assert.ok(names.row >= 28, `${name} տողը ${names.row.toFixed(0)} px է`);
    assert.ok(dots + rem * 4.5 < panel.top, `${name} կետերը ապակուն չեն հասնում`);
  }
});

// Ինչ է անում այս ֆայլը. ստուգում է v3-ի տեղերը բոլոր էկրաններում (ապակի, թեք քարտեր, որոնում, անունների պատուհան)՝ layout.ts և surface.ts։
