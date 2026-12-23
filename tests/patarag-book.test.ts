import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";

import { checkBook, diffRows, parasToText, textToParas, undoChange } from "../app/utils/patarag-edit";
import { applyPatches } from "../app/utils/patarag-patches";
import { dayVariant, easterDay, liturgyDay } from "../app/utils/patarag-day";
import { breakable, computeLandmarks, hasText, isFreshPlace, type PataragBook, PLACE_TTL, sameVoice, sectionsOf, visibleIn } from "../app/utils/patarag-book";

const book = JSON.parse(readFileSync("app/data/patarag-book.json", "utf8")) as PataragBook;
const texts = (row: PataragBook["rows"][number]) => JSON.stringify(row);

test("Պատարագամատույց. JSON-ը համընկնում է md ֆայլերին (սկրիպտը նորից գործարկված է)", () => {
  const before = readFileSync("app/data/patarag-book.json", "utf8");
  execFileSync("node", ["scripts/build-pataragamatuyc.mjs"], { stdio: "pipe" });
  assert.equal(readFileSync("app/data/patarag-book.json", "utf8"), before, "գործարկեք node scripts/build-pataragamatuyc.mjs և commit արեք JSON-ը");
});

test("Պատարագամատույց. նշիչներ և markdown չեն մնացել տեքստում", () => {
  for (const row of book.rows) assert.doesNotMatch(texts(row), /\[\[|\*\*|<!--/u, `էջ ${row.page}`);
});

test("Պատարագամատույց. միայն Սուրբ Պատարագը (Հոգեհանգստյան կարգը՝ էջ 56-ից, կայքում չկա)", () => {
  assert.ok(book.rows.length > 300);
  assert.ok(book.rows.every((row) => row.page <= 55));
  assert.ok(!JSON.stringify(book).includes("Հոգեհանգստ"));
});

test("Պատարագամատույց. միայն ծածուկ ունեցող թարգմանությունը սեղմելով չի բացվում (դատարկ կլիներ)", () => {
  const onlySecret = book.rows.find((row) => row.k === "say" && row.g && row.g.paras.length && row.g.paras.every((para) => "secret" in para));
  assert.ok(onlySecret && onlySecret.k === "say");
  assert.equal(hasText(onlySecret.g), false);
  const spoken = book.rows.find((row) => row.k === "say" && row.g?.paras.some((para) => "t" in para));
  assert.ok(spoken && spoken.k === "say" && hasText(spoken.g));
});

test("Պատարագամատույց. ծածուկի նշում կա, բացատրությունները բոլոր ռեժիմներում են (փակ)", () => {
  assert.ok(book.rows.some((row) => row.k === "secret" || (row.k === "say" && row.g?.paras.some((para) => "secret" in para))));
  const explain = book.rows.find((row) => row.k === "explain")!;
  assert.equal(visibleIn(explain, "grabar"), true);
  const onlyAshkharhabar = book.rows.find((row) => row.k === "say" && row.a && !row.g)!;
  assert.equal(visibleIn(onlyAshkharhabar, "grabar"), false);
  assert.equal(visibleIn(onlyAshkharhabar, "ashkharhabar"), true);
});

test("Պատարագամատույց. նկարները ունեն WebP ֆայլ, նոտաների սկաները կայքում չկան (միայն ABC)", () => {
  const files = book.rows.flatMap((row) => row.k === "image" ? [row.file] : []);
  assert.ok(files.length > 10);
  for (const file of files) assert.ok(existsSync(`public/patarag/${file}.webp`), file);
  for (const scan of Object.values(book.music)) {
    assert.equal(scan.file, null, scan.title);
    assert.ok(scan.abc, scan.title);
  }
  assert.ok(!readdirSync("public/patarag").some((file) => file.includes("-nota-")));
});

test("Պատարագամատույց. Խոստովանության կարգը (էջ 48–49) կայքում չկա, վարագույրի բացումը մնում է", () => {
  const all = JSON.stringify(book.rows);
  assert.ok(!all.includes("Խոստովանութիւնն եւ Արձակումն"));
  assert.ok(!all.includes("Մեղայ ամենասուրբ Երրորդութեանն"));
  assert.ok(readFileSync("docs/pataragamatuyc/grabar/048.md", "utf8").includes("Մեղայ ամենասուրբ Երրորդութեանն"));
  const communion = book.rows.findIndex((row) => row.k === "h" && row.g === "Սուրբ Հաղորդութիւն");
  assert.ok(book.rows.slice(communion - 3, communion).some((row) => row.k === "rubric" && JSON.stringify(row.g).includes("զվարագոյրն")));
});

test("Պատարագամատույց. նույն խոսողի հաջորդական տողերում անունը մեկ անգամ է", () => {
  const choir = (text: string) => ({ page: 1, k: "say" as const, who: "choir" as const, g: { label: "Դպիրքն", paras: [{ t: text }] } });
  assert.equal(sameVoice(choir("Ա"), choir("Բ")), true);
  assert.equal(sameVoice(undefined, choir("Ա")), false);
  assert.equal(sameVoice({ ...choir("Ա"), who: "priest" }, choir("Բ")), false);
  assert.equal(sameVoice({ page: 1, k: "rubric", g: ["Ցուցում"] }, choir("Բ")), false);
});

test("Պատարագամատույց. «Որտե՞ղ ենք»-ի պահերը իրենց տողերին են", () => {
  assert.ok(book.landmarks.some((mark) => mark.title === "«Հայր մեր»"));
  assert.ok(book.landmarks.filter((mark) => mark.title.startsWith("Վարագույրը")).length >= 5);
  for (const mark of book.landmarks) assert.equal(book.rows[mark.row].page, mark.page);
});

test("Պատարագամատույց. բաժինները՝ ըստ վերնագրերի, եզակի id-ներով, տողերի համարները ամբողջ գրքից", () => {
  const sections = sectionsOf(book.rows);
  assert.equal(new Set(sections.map((section) => section.id)).size, sections.length);
  for (const section of sections) for (const { row, index } of section.rows) assert.equal(book.rows[index], row);
});

test("Պատարագամատույց. վերջին տեղը հիշվում է 3 ժամ (հին Հոգեհանգստինը՝ ոչ)", () => {
  const now = Date.now();
  assert.equal(isFreshPlace({ row: 40, t: now - 1000 }, now), true);
  assert.equal(isFreshPlace({ part: "patarag", row: 40, t: now - 1000 }, now), true);
  assert.equal(isFreshPlace({ row: 40, t: now - PLACE_TTL - 1 }, now), false);
  assert.equal(isFreshPlace({ part: "hogehangist", row: 40, t: now }, now), false);
  assert.equal(isFreshPlace(null, now), false);
});

test("Պատարագամատույց. նոտաները (ABC). բառերի միջև՝ անտեսանելի տակտագիծ, կամարի ներսում՝ ոչ", () => {
  assert.equal(breakable("K:F\nG2 (BA) (F3G/F/ E8) |]\nw: Խոր _ րէ"), "K:F\nG2 [|] (BA) [|] (F3G/F/ E8) |]\nw: Խոր _ րէ");
  assert.equal(breakable("c2 | c2 [|] d2"), "c2 | c2 [|] d2");
  const written = Object.entries(book.music).filter(([, scan]) => scan.abc);
  assert.ok(written.length >= 3);
  for (const [id, scan] of written) {
    assert.match(scan.abc!, /^X:1$/mu, id);
    assert.match(scan.abc!, /^K:/mu, id);
    assert.doesNotMatch(scan.abc!, /^%/mu, id);
    assert.doesNotMatch(scan.abc!.split("\n").filter((line) => line.startsWith("w:")).join(" "), /\p{L}_|_\p{L}/u, `${id}. «_»-ը բառին կպած չլինի (abcjs-ը տպում է)`);
  }
});

test("Պատարագամատույց. զգեստավորումից՝ միայն բացատրությունը, հետո Տերունական աղոթք (քահանա, առանց նոտաների)", () => {
  const [, vesting, explain, heading, prayer] = book.rows;
  assert.equal(vesting.k === "h" && vesting.g, "Զգեստաւորումն");
  assert.equal(explain.k, "explain");
  assert.equal(heading.k === "h" && heading.g, "Աղօթք Տէրունական");
  assert.ok(prayer.k === "say" && prayer.who === "priest" && !prayer.music && prayer.g?.paras[0] && "t" in prayer.g.paras[0] && prayer.g.paras[0].t.startsWith("Հայր մեր"));
  // Զգեստավորման աղոթքները թաքցված են, բայց մայր ֆայլում մնում են
  assert.ok(!JSON.stringify(book.rows).includes("Զգեցո ինձ, Տէր"));
  assert.ok(readFileSync("docs/pataragamatuyc/grabar/003.md", "utf8").includes("Զգեցո ինձ, Տէր"));
  // Քահանայի Խոստովանանքը (էջ 5–6) կայքում է (վերադարձված 2026-12-08), եպիսկոպոսի մասին բացատրությամբ
  const confession = book.rows.findIndex((row) => row.k === "h" && row.g === "Խոստովանանք");
  assert.ok(confession > 0);
  assert.ok(JSON.stringify(book.rows[confession + 1]).includes("Խոստովանիմ առաջի Աստուծոյ"));
  assert.ok(book.rows.some((row) => row.k === "explain" && row.a.includes("եպիսկոպոսը")));
  assert.deepEqual(book.landmarks.slice(0, 2).map((mark) => mark.row), [0, 3]);
  assert.ok(!book.landmarks.some((mark) => mark.title === "Խոստովանություն"));
  assert.equal(book.landmarks.filter((mark) => mark.title.includes("Հայր մեր")).length, 2);
});

test("Պատարագամատույց խմբագրիչ. «Որտե՞ղ ենք»-ը նույնն է, ինչ սկրիպտինը", () => {
  assert.deepEqual(computeLandmarks(book.rows).map(({ row, title }) => [row, title]), book.landmarks.map(({ row, title }) => [row, title]));
});

test("Պատարագամատույց խմբագրիչ. տեքստ ↔ պարբերություններ (թավ, բացատ, ծածուկ) առանց կորստի", () => {
  for (const row of book.rows) {
    if (row.k !== "say") continue;
    for (const side of [row.g, row.a]) if (side) assert.deepEqual(textToParas(parasToText(side.paras)), side.paras);
  }
  assert.deepEqual(textToParas("Ա\n**Բ**\n\nԳ\n[[ծածուկ]]"), [{ t: "Ա" }, { t: "Բ", b: true }, { t: "Գ", gap: true }, { secret: true }]);
});

test("Պատարագամատույց խմբագրիչ. ստուգումը ընդունում է գիրքը, մերժում է օտար դաշտերն ու նկարի հասցեները", () => {
  const checked = checkBook(book);
  assert.equal(checked.rows.length, book.rows.length);
  assert.deepEqual(JSON.parse(JSON.stringify(checked.rows)), JSON.parse(JSON.stringify(book.rows)));
  assert.throws(() => checkBook({ ...book, rows: [{ k: "image", page: 1, id: "x", caption: "", file: "", w: 1, h: 1, src: "https://evil.example/x.png" }] }));
  assert.throws(() => checkBook({ ...book, rows: [{ k: "say", page: 1, who: "hacker" }] }));
  assert.equal("x" in checkBook({ ...book, rows: [{ k: "secret", page: 1, x: 1 }] }).rows[0], false);
});

test("Պատարագամատույց. Claude-ի փոփոխությունները կիրառվում են մեկ անգամ, բոլոր տողերը գտնվում են", () => {
  const { book: patched, notes } = applyPatches(book);
  assert.ok(notes.length > 0 && notes.every((note) => !note.includes("չկիրառվեց")), notes.join("\n"));
  assert.deepEqual(applyPatches(patched).notes, []);
  const at = (test: (row: PataragBook["rows"][number]) => boolean) => patched.rows.findIndex(test);
  const curtain = at((row) => row.k === "rubric" && JSON.stringify(row).includes("քարշեսցեն զվարագոյրն"));
  const flower = at((row) => row.k === "say" && row.music === "nor-tsaghik");
  const chosen = at((row) => JSON.stringify(row).includes("Ընտրեալդ յԱստուծոյ"));
  const opens = at((row) => row.k === "rubric" && JSON.stringify(row).includes("Բացցեն զվարագոյրն"));
  assert.ok(curtain < flower && flower < chosen && chosen < opens);
  assert.ok(patched.rows[chosen].check && patched.rows[flower].check);
  assert.ok(!patched.rows.some((row) => row.k === "h" && JSON.stringify(row).includes("Նարեկացւոյն")));
  const hymn = patched.rows.find((row) => row.k === "say" && JSON.stringify(row.g).includes("Որ գերագոյն քան զերկինս"));
  assert.ok(hymn?.k === "say" && hymn.a?.paras.length === 3 && !hymn.check);
  assert.ok(checkBook(patched).rows.length === patched.rows.length);
  // Ճաշու սաղմոսն ու շարականը՝ ցուցման տակ, հարցերի համարները՝ բացատրություններում
  const chashu = at((row) => row.k === "rubric" && JSON.stringify(row).includes("զՃաշու սաղմոսն"));
  assert.ok(JSON.stringify(patched.rows.slice(chashu + 1, chashu + 8)).includes("Զթագաւորն փառաց Քրիստոս"));
  for (const number of ["3", "5", "7", "9"]) assert.ok(patched.rows.some((row) => row.k === "explain" && row.a.endsWith(`⚑ Հարց ${number}`)), number);
});

test("Պատարագամատույց. կայքում երևացող ամեն գրաբար տող ունի աշխարհաբար թարգմանություն", () => {
  const saved = JSON.parse(readFileSync("app/data/patarag-saved.json", "utf8")) as PataragBook;
  const { book: shown, notes } = applyPatches(saved);
  assert.ok(notes.every((note) => !note.includes("չկիրառվեց")), notes.join("\n"));
  const missing = shown.rows.filter((row) => row.k === "say" && row.only !== "full" && hasText(row.g) && !hasText(row.a));
  assert.deepEqual(missing.map(texts), []);
  // «Օրհնիր, տեր»-ը իր տողի տակ է, ոչ թե նախորդի
  const peace = shown.rows.findIndex((row) => row.k === "say" && texts(row).includes("Ընկալ, կեցո եւ ողորմեա") && texts(shown.rows[shown.rows.indexOf(row) + 1]).includes("Օրհնեա, տէր:"));
  assert.ok(peace >= 0 && !texts(shown.rows[peace]).includes("Օրհնիր, տեր") && texts(shown.rows[peace + 1]).includes("Օրհնիր, տեր"));
});

test("Պատարագամատույց խմբագրիչ. «Ի՞նչ փոխվեց»", () => {
  const rows = book.rows.slice(0, 6);
  const edited = structuredClone(rows);
  edited.splice(2, 1);
  edited.push({ k: "sign", page: 1, sign: "↓" });
  const changes = diffRows(rows, edited);
  assert.deepEqual(changes.map((change) => change.kind), ["removed", "added"]);
  const renamed = structuredClone(rows);
  if (renamed[0].k === "h") renamed[0].g = "Նոր";
  assert.deepEqual(diffRows(rows, renamed).map((change) => [change.kind, change.text]), [["changed", "Նոր"]]);
});

test("Երեքսրբեան. օրվա տարբերակը", () => {
  assert.equal(easterDay(2026), "2026-04-05");
  assert.equal(easterDay(2027), "2027-03-28");
  assert.equal(dayVariant("2026-04-05").key, "harutyun");
  assert.equal(dayVariant("2026-03-29").key, "galoc"); // Ծաղկազարդ
  assert.equal(dayVariant("2026-05-24").key, "galoc"); // Հոգեգալուստ
  assert.equal(dayVariant("2026-07-12").key, "haytnutyun"); // Վարդավառ
  assert.equal(dayVariant("2026-08-16").key, "pokhum");
  assert.equal(dayVariant("2026-09-13").key, "khach"); // Խաչվերաց
  assert.equal(dayVariant("2026-12-13").key, "harutyun");
  assert.equal(dayVariant("2027-01-06").key, "haytnutyun");
  const day = liturgyDay("2026-12-08");
  assert.equal(day.day, "2026-12-13");
  assert.match(day.line, /^Մոտակա կիրակի՝ 13 դեկտեմբերի/);
  assert.match(liturgyDay("2026-12-13").line, /^Այսօր՝ կիրակի, 13 դեկտեմբերի/);
  const rows = applyPatches(book).book.rows.filter((row) => row.day);
  assert.deepEqual(rows.map((row) => row.day), ["harutyun", "harutyun", "haytnutyun", "galoc", "pokhum", "khach"]);
  assert.equal(checkBook({ ...book, rows }).rows.every((row) => row.day), true);
});

test("Չեղարկել մեկ փոփոխությունը՝ իր տեղում, հետագաները պահելով", () => {
  const say = (t: string) => ({ k: "explain", page: 1, a: t }) as PataragBook["rows"][number];
  const v1 = [say("Ա"), say("Տ"), say("Բ"), say("Տ"), say("Գ")];
  const v2 = [say("Ա"), say("Տ"), say("Բ"), say("Գ")]; // ջնջվեց երկրորդ «Տ»-ն
  const v3 = [say("Ա"), say("Տ"), say("Բ"), say("Գ"), say("Դ")]; // հետո ավելացավ «Դ»
  const undone = undoChange(v1, v2, v3);
  assert.deepEqual(undone.rows.map((row) => row.k === "explain" && row.a), ["Ա", "Տ", "Բ", "Տ", "Գ", "Դ"]);
  assert.equal(undone.at, 3);
  const added = undoChange(v3.slice(0, 4), v3, undone.rows);
  assert.deepEqual(added.rows.map((row) => row.k === "explain" && row.a), ["Ա", "Տ", "Բ", "Տ", "Գ"]);
  const changed = undoChange([say("Ա"), say("Բ")], [say("Ա"), say("Բ2")], [say("Ա"), say("Բ2"), say("Գ")]);
  assert.deepEqual(changed.rows.map((row) => row.k === "explain" && row.a), ["Ա", "Բ", "Գ"]);
  assert.equal(changed.at, 1);
});
