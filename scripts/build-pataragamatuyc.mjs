#!/usr/bin/env node
// Պատարագամատույց. docs/pataragamatuyc/{grabar,ashkharhabar}/NNN.md → app/data/patarag-book.json։
// Գրաբարն ու աշխարհաբարը զուգակցվում են ըստ էջի և խոսողների հերթականության (LCS)։
// Չզուգակցվածները տպվում են ստուգման ցուցակով։ Գործարկում՝ node scripts/build-pataragamatuyc.mjs [--report]
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(ROOT, "docs/pataragamatuyc");
const OUTPUT = join(ROOT, "app/data/patarag-book.json");
// Միայն Պատարագը (էջ 1–55)։ Էջ 56–61-ը Հոգեհանգստյան կարգն է, տիրոջ որոշմամբ կայքում չկա։
const PAGES = 55;
const report = process.argv.includes("--report");

/** Ով է ասում. գրաբար և աշխարհաբար վերնագրերը → մեկ բանալի։ */
const WHO = {
  "Քահանայ": "priest", "Քահանայն": "priest", "Քահանան": "priest",
  "Սարկաւագն": "deacon", "Սարկավագը": "deacon",
  "Դպիրքն": "choir", "Դպիրները": "choir",
  "Ժողովուրդն": "people", "Ժողովուրդը": "people",
  "Դպիրքն եւ ժողովուրդն": "all", "Դպիրները եւ ժողովուրդը": "all",
  "Եպիսկոպոսն": "bishop", "Եպիսկոպոսը": "bishop",
};

/**
 * Էջ 1–27-ի նոտաները, որոնց տակ գրաբար տեքստը առանձին գրված չէ (README. «Կայքի փուլում այս կանոնը կկիրառվի
 * նաև էջ 1–22-ի նոտաների վրա»)։ Տեքստը՝ նոտաների տակի վանկերից (առանց երգային «ը»-երի), նույն գրքում արդեն
 * գրված ձևով («Եւ ընդ հոգւոյդ քում:», «Տէր ողորմեա:»). Աստծուն վերաբերող դերանունները՝ մեծատառ։ ⚑ Ճշտել։
 * Բանալին՝ նոտայի ID, արժեքը՝ դպիրների միավորներ (ամեն մեկը՝ տողերի ցուցակ, "" = նոր տուն)։
 */
const NOTA_TEXT = {
  "004": [["Խորհուրդ խորին անհաս անսկիզբն որ զարդարեցեր", "զվերին պետութիւնդ, ի յառագաստ անմատոյց լուսոյն·", "գերապանծ փառօք զդասս հրեղինաց:", "",
    "Թագաւոր երկնաւոր զեկեղեցի Քո անշարժ", "պահեա· եւ զերկրպագուս", "անուանդ Քում պահեա ի խաղաղութեան:"]],
  "012-1": [["Եւ ընդ հոգւոյդ քում:"]],
  "012-2": [["Առաջի Քո Տէր:"]],
  "014-1": [["Սուրբ Աստուած, սուրբ եւ հզօր, սուրբ եւ անմահ,", "որ յարեար ի մեռելոց· ողորմեա մեզ:"]],
  "015-1": [["Տէր ողորմեա:"]],
  "016-1": [["Յիշեա Տէր եւ ողորմեա:"], ["Տէր ողորմեա·"]],
  "017-1": [["Քեզ Տեառնդ յանձն եղիցուք:"], ["Տէր ողորմեա· Տէր ողորմեա· Տէր ողորմեա:"]],
  "018-1": [["Փառք Քեզ Տէր Աստուած մեր:"]],
  "018-2": [["Ասէ Աստուած:"]],
  "018-3": [["Փառք Քեզ Տէր Աստուած մեր:"]],
  "020-1": [["Կեցո Տէր:"]],
  "020-2": [["Շնորհեա Տէր:"]],
  "021-1": [["Տէր ողորմեա·"], ["Քեզ Տեառնդ յանձն եղիցուք:"], ["Տէր ողորմեա· Տէր ողորմեա· Տէր ողորմեա:"]],
  "022-1": [["Ամէն:"]],
  "026-1": [["Կեցո Տէր եւ ողորմեա:"]],
};

/** Էջ 1-ի գրքի վերնագրերը (առանց #-ի). գրքի անունը չի կրկնվում, մնացածը՝ վերնագիր։ */
const PAGE_ONE = {
  "ՊԱՏԱՐԱԳ ՀԱՅԱՍՏԱՆԵԱՅՑ ԵԿԵՂԵՑՒՈՅ": 0, "ՊԱՏԱՐԱԳ ՀԱՅԱՍՏԱՆԵԱՅՑ ԵԿԵՂԵՑՎՈ": 0,
  "Պատրաստութիւն": 1, "Պատրաստություն": 1, "Զգեստաւորումն": 2, "Զգեստավորում": 2,
};
/** Ցուցում-վերնագրեր առանց «·»-ի (դրանց տակ երգն է)։ */
const LABELS = { "Դպրաց դասը երգում է զգեստավորման շարականը": "choir" };

// Ինքնաստուգման համար. թաքնված տողերը JSON-ում չպետք է լինեն (եթե նույն տողը այլ տեղ բաց չէ, օր.՝ «Փառք Հօր…»)
const hiddenLines = new Set();
const openLines = new Set();

const musicTitles = new Map(); // նոտայի ID → անուն (առաջին անգամ)
const noteMusic = (marker) => {
  const [id, ...rest] = marker.split(" — ");
  const title = rest.join(" — ").replace(/\s*\((?:շարունակ|կրկնության)[^)]*\)/gu, "").trim();
  if (!musicTitles.has(id.trim())) musicTitles.set(id.trim(), title);
  return { id: id.trim(), title };
};

const readPage = (lang, page) => readFileSync(join(SOURCE, lang, `${String(page).padStart(3, "0")}.md`), "utf8");

/** Մեկ լեզվի բոլոր էջերը → տարրերի ցուցակ ըստ էջի։ Թաքնված հատվածների վիճակը անցնում է էջից էջ։ */
function parseLanguage(lang) {
  const state = { hidden: null, secret: null, last: null };
  const pages = [];
  for (let page = 1; page <= PAGES; page += 1) pages.push(parsePage(readPage(lang, page), page, lang, state));
  if (state.hidden) throw new Error(`${lang}: «${state.hidden}» հատվածը փակված չէ`);
  return pages;
}

function parsePage(source, page, lang, state) {
  const syllables = new Map();
  // Նոտայի տակի վանկերը (մեկնաբանություն նոտայից անմիջապես հետո) պահվում են ստուգման համար, մնացածը ջնջվում է։
  const text = source
    .replace(/(\[\[նոտա: ([^\]]+)\]\])\n<!--([\s\S]*?)-->/gu, (_, marker, title, body) => { syllables.set(title, body.trim()); return marker; })
    .replace(/<!--[\s\S]*?-->/gu, "");
  const items = [];
  let unit = null;
  let ended = null; // նախորդ պարբերության միավորը (դատարկ տողից առաջ)
  let started = false; // էջի առաջին պարբերությունն անցել է
  const lines = text.split("\n").map((line) => line.trim());
  const speech = () => { if (state.secret) state.secret.show = true; };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line === "[[ծածուկ]]" || line === "[[չի ասվում]]") {
      if (state.hidden) throw new Error(`${lang} էջ ${page}: ներդրված թաքնված հատված`);
      state.hidden = line === "[[ծածուկ]]" ? "secret" : "omit";
      if (state.hidden === "secret") {
        // Նշումը դրվում է բացման տեղում. ցույց է տրվում, միայն եթե ներսում աղոթք կա (ոչ միայն ցուցում)։
        state.secret = { show: false, inUnit: Boolean(unit) };
        if (unit) unit.paras.push({ secret: state.secret });
        else items.push({ k: "secret", secret: state.secret });
      }
      continue;
    }
    if (line === "[[/ծածուկ]]" || line === "[[/չի ասվում]]") {
      if (!state.hidden) throw new Error(`${lang} էջ ${page}: փակող նշիչ առանց բացողի`);
      state.hidden = null;
      state.secret = null;
      continue;
    }
    const speaker = line.match(/^\*([^*].*)·\*$/u);
    // Ծածուկ հատվածի ներսում վերնագրերն ու նկարները աղոթք չեն. մնում են տեսանելի (օր.՝ էջ 9 «Առաջադրութիւնն»)
    const passes = state.hidden === "secret" && (/^#{1,3} /u.test(line) || line.startsWith("[[նկար: "));
    if (state.hidden && !passes) {
      // Թաքնված տեքստը կայքում չկա. ծածուկի ներսում խոսողը, թավ տեքստը կամ խոսողի տակի տողը՝ աղոթք է։
      if (state.hidden === "secret" && line && !line.startsWith("[[") && (speaker || /^\*\*/u.test(line) || state.secret.inUnit || unit)) speech();
      if (speaker) unit = { k: "say", hiddenOnly: true };
      else if (line.length > 30 && !line.startsWith("[[")) hiddenLines.add(line.replace(/\*/gu, ""));
      continue;
    }
    if (!line) { if (unit) ended = unit; unit = null; continue; }
    openLines.add(line.replace(/\*/gu, ""));
    if (page === 1 && line in PAGE_ONE) { if (PAGE_ONE[line]) items.push({ k: "h", level: PAGE_ONE[line], text: line }); unit = null; continue; }
    if (/^\[[^[\]]+\]$/u.test(line)) continue; // «[խաչքարի զարդանկար]»՝ զարդ
    const body = line.replace(/^\*\*/u, "");
    const isText = !/^(\[\[|#|\*[^*])/u.test(line) && !/^\*\*\*/u.test(line);
    const opening = !started;
    if (opening && isText && state.last && body[0] !== body[0].toUpperCase()) {
      // Նախորդ էջի միավորի շարունակությունը («պատրաս-» + «տեմ:» → մեկ բառ, կիսատ նախադասությունը՝ նույն պարբերությունում)
      const bold = /^\*\*(.+)\*\*$/u.exec(line);
      const text = bold ? bold[1] : line;
      const tail = state.last.paras.at(-1);
      if (tail?.t && Boolean(tail.b) === Boolean(bold) && tail.t.endsWith("-")) tail.t = `${tail.t.slice(0, -1)}${text}`;
      else if (tail?.t && Boolean(tail.b) === Boolean(bold) && !/[:·]$/u.test(tail.t)) tail.t = `${tail.t} ${text}`;
      else state.last.paras.push({ t: text, ...(bold ? { b: true } : {}) });
      unit = state.last;
      started = true;
      continue;
    }
    if (!line.startsWith("[[նշան")) started = true;
    const heading = line.match(/^(#{1,3}) (.+)$/u);
    if (heading) { items.push({ k: "h", level: heading[1].length, text: heading[2] }); unit = null; continue; }
    const marker = line.match(/^\[\[(նշան|նոտա|նկար|զարդ): (.+)\]\]$/u);
    if (marker) {
      if (marker[1] === "նոտա" && unit && !unit.paras.length) { unit.music = noteMusic(marker[2]).id; continue; } // խոսողի տակ դրված նոտա
      unit = null;
      if (marker[1] === "նշան") items.push({ k: "sign", sign: marker[2] });
      if (marker[1] === "նոտա") items.push({ k: "music", ...noteMusic(marker[2]), syllables: syllables.get(marker[2]) ?? "" });
      if (marker[1] === "նկար") {
        const [id, ...rest] = marker[2].split(" — ");
        items.push({ k: "image", id: id.trim(), caption: rest.join(" — ").trim() });
      }
      continue; // զարդերը չեն ցուցադրվում
    }
    if (line.startsWith("[[")) throw new Error(`${lang} էջ ${page}: անհայտ նշիչ ${line}`);
    if (speaker) {
      const who = WHO[speaker[1]];
      if (!who) throw new Error(`${lang} էջ ${page}: անհայտ խոսող «${speaker[1]}»`);
      unit = { k: "say", who, label: speaker[1], paras: [] };
      items.push(unit);
      continue;
    }
    const explain = line.match(/^\*\*\*(.+)\*\*\*$/u) ?? line.match(/^\*([^*].*[^*])\*$/u); // ***…*** կամ *…*՝ բացատրություն
    if (explain) {
      const text = explain[1];
      if (opening && state.lastExplain && text[0] !== text[0].toUpperCase()) {
        // Նախորդ էջից շարունակվող բացատրություն («հա-» + «մար»)
        const previous = state.lastExplain;
        previous.text = previous.text.endsWith("-") ? `${previous.text.slice(0, -1)}${text}` : `${previous.text} ${text}`;
      } else items.push({ k: "explain", text });
      unit = null;
      continue;
    }
    const bold = line.match(/^\*\*(.+)\*\*$/u);
    if (line.includes("*") && !bold) throw new Error(`${lang} էջ ${page}: անծանոթ ձևաչափ «${line.slice(0, 60)}»`);
    const next = lines[index + 1] ?? "";
    if (!unit && !bold && line in LABELS) {
      unit = { k: "say", who: LABELS[line], label: line, joinable: true, paras: [] };
      items.push(unit);
      continue;
    }
    if (!unit && !bold && line.endsWith("·") && next && (!next.startsWith("[[") || next === "[[ծածուկ]]") && !next.startsWith("#")) {
      // «Շապկին·», «…ասէ·». ցուցում-վերնագիր, որի տակ աղոթքն է
      unit = { k: "say", who: "label", label: line.slice(0, -1), joinable: true, paras: [] };
      items.push(unit);
      continue;
    }
    if (unit?.hiddenOnly) unit = null;
    if (bold) {
      if (!unit) { unit = { k: "say", who: "cont", label: "", paras: [] }; items.push(unit); }
      unit.paras.push({ t: bold[1], b: true });
      continue;
    }
    if (unit) { unit.paras.push({ t: line }); continue; }
    if (ended?.joinable && ended === items.at(-1) && !ended.paras.at(-1)?.b) {
      // Սաղմոսի տները (դատարկ տողով բաժանված)՝ նույն «…ասեն·» ցուցման տակ (էջ 1)
      unit = ended;
      unit.paras.push({ t: line, gap: true });
      continue;
    }
    const last = items.at(-1);
    if (last?.k === "rubric" && lines[index - 1]) last.lines.push(line);
    else items.push({ k: "rubric", lines: [line] });
  }
  // Ավետարանի ընթերցում («Տէրն մեր Յիսուս Քրիստոս ասէ:» + տեքստ, էջ 58–59)՝ ցուցում-վերնագիր և տեքստ
  items.forEach((item, index) => {
    if (item.k === "rubric" && item.lines.length > 1 && item.lines[0].endsWith(":")) {
      items[index] = { k: "say", who: "label", label: item.lines[0], paras: item.lines.slice(1).map((t) => ({ t })) };
    }
  });
  // Հաջորդ էջը կարող է շարունակել վերջին միավորը կամ բացատրությունը
  const tail = [...items].reverse().find((item) => item.k !== "sign" && item.k !== "music");
  state.last = tail?.k === "say" && tail.paras?.length ? tail : null;
  state.lastExplain = tail?.k === "explain" ? tail : null;
  return { page, items };
}

/** Նոտաներ. նոտայից հետո առանց խոսողի թավ տեքստը՝ երգվողն է (դպիրներ)։ Առանց տեքստի նոտան՝ NOTA_TEXT-ից։ */
function applyMusic(pages, lang, notes) {
  for (const { page, items } of pages) {
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (item.k !== "music") continue;
      let next = index + 1;
      while (items[next]?.k === "sign") next += 1;
      const following = items[next];
      if (following?.k === "say" && following.who === "cont") { following.who = "choir"; following.music = item.id; continue; }
      if (following?.k === "say" && ["choir", "people", "all"].includes(following.who)) { following.music = item.id; continue; }
      const own = NOTA_TEXT[item.id];
      if (lang === "grabar" && own) {
        const units = own.map((lines) => ({ k: "say", who: "choir", label: "", music: item.id, rebuilt: true,
          paras: lines.filter(Boolean).map((t, line) => ({ t, b: true, ...(line && !lines[lines.indexOf(t) - 1] ? { gap: true } : {}) })) }));
        items.splice(index + 1, 0, ...units);
        rebuilt.push(`էջ ${page}: ${item.id} → ${own.map((lines) => lines.filter(Boolean).join(" / ")).join(" | ")}`);
        continue;
      }
      notes.push(`${lang} էջ ${page}: նոտա ${item.id} «${item.title}» առանց տեքստի${item.syllables ? ` · վանկեր՝ ${item.syllables.replace(/\s+/gu, " ").slice(0, 160)}` : ""}`);
    }
  }
}

/** Վերջնական տեսք. թաքնվածները հանված, դատարկ միավորները ջնջված։ */
function finalize(items) {
  const out = [];
  for (const item of items) {
    if (item.k === "music") continue;
    if (item.k === "secret") { if (item.secret.show) out.push({ k: "secret" }); continue; }
    if (item.k === "say") {
      if (item.hiddenOnly) continue;
      const paras = item.paras.flatMap((para) => para.secret ? (para.secret.show ? [{ secret: true }] : []) : [para]);
      const merged = paras.filter((para, index) => !(para.secret && paras[index - 1]?.secret));
      if (!merged.length) continue;
      out.push({ k: "say", who: item.who, label: item.label, ...(item.music ? { music: item.music } : {}), ...(item.rebuilt ? { rebuilt: true } : {}), paras: merged });
      continue;
    }
    out.push(item);
  }
  return out;
}

/** Զուգակցման բանալի. բացատրություններն ու նշանները չեն մասնակցում (դրանք մնում են իրենց տեղում)։ */
// Պատասխանողները (դպիրներ, ժողովուրդ, բոլորը) երկու լեզվում երբեմն տարբեր են նշված (օր.՝ «Հայր մեր», էջ 41)։
const RESPONSE = new Set(["choir", "people", "all", "cont"]);
const keyOf = (item) => item.k === "h" ? `h${item.level}` : item.k === "say" ? `say:${RESPONSE.has(item.who) ? "response" : item.who}` : item.k;
const aligned = (item) => item.k !== "explain" && item.k !== "image";

/** Երկու ցուցակի LCS-ով զուգակցում → տողեր { g, a }։ */
function align(grabar, ashkharhabar) {
  const left = grabar.filter(aligned);
  const right = ashkharhabar.filter(aligned);
  const table = Array.from({ length: left.length + 1 }, () => new Int16Array(right.length + 1));
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      table[i][j] = keyOf(left[i]) === keyOf(right[j]) ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && keyOf(left[i]) === keyOf(right[j])) pairs.push([left[i++], right[j++]]);
    else if (j < right.length && (i === left.length || table[i][j + 1] >= table[i + 1][j])) pairs.push([null, right[j++]]);
    else pairs.push([left[i++], null]);
  }
  // Բացատրություններն ու նկարները՝ իրենց լեզվի նախորդ տարրից հետո
  const rows = [];
  const extrasAfter = new Map();
  for (const [lang, list] of [["g", grabar], ["a", ashkharhabar]]) {
    let previous = null;
    for (const item of list) {
      if (aligned(item)) { previous = item; continue; }
      const extras = extrasAfter.get(previous) ?? [];
      extras.push({ [lang]: item });
      extrasAfter.set(previous, extras);
    }
  }
  rows.push(...(extrasAfter.get(null) ?? []));
  for (const [g, a] of pairs) {
    rows.push({ ...(g ? { g } : {}), ...(a ? { a } : {}) });
    rows.push(...((g && extrasAfter.get(g)) ?? []), ...((a && extrasAfter.get(a)) ?? []));
  }
  return rows;
}

/** Տողը JSON-ի համար. ընդհանուր դաշտերը (տեսակ, ով, նշան) վեր են բարձրացվում։ */
function compact({ g, a }, page) {
  const base = g ?? a;
  const row = { k: base.k, page };
  if (base.k === "sign") return { ...row, sign: (a ?? g).sign };
  if (base.k === "secret") return row;
  if (base.k === "explain") return { ...row, a: base.text };
  if (base.k === "image") {
    const file = scanFile(base.id, false);
    return { ...row, id: base.id, caption: base.caption, file, ...webpSize(file) };
  }
  if (base.k === "h") return { ...row, level: base.level, ...(g ? { g: g.text } : {}), ...(a ? { a: a.text } : {}) };
  if (base.k === "rubric") return { ...row, ...(g ? { g: g.lines } : {}), ...(a ? { a: a.lines } : {}) };
  const who = g && g.who !== "cont" ? g.who : a && a.who !== "cont" ? a.who : "cont";
  const side = (item) => ({ label: item.label, paras: item.paras, ...(item.rebuilt ? { rebuilt: true } : {}) });
  return { ...row, who, ...((g ?? a).music || a?.music ? { music: g?.music ?? a.music } : {}), ...(g ? { g: side(g) } : {}), ...(a ? { a: side(a) } : {}) };
}

// Սկաները՝ docs/pataragamatuyc/scans (կայքում՝ public/patarag/<անուն>.webp, build-pataragamatuyc-images.mjs)
const SCANS = readdirSync(join(SOURCE, "scans")).sort();
const missingScans = [];
/** «044-1» → 044-1-hamberdutyun, նոտա «012-1» → 012-nota-1-…, «004» → 004-nota-…, «020-2» → 020-nota-1-2-… */
const SCAN_ALIAS = { "017-1": "016-1" }; // էջ 17-ի նոտան էջ 16-ի շարունակությունն է (նույն սկանը)
function scanFile(key, music) {
  const id = (music && SCAN_ALIAS[key]) || key;
  const [page, number] = id.split("-");
  const found = SCANS.find((file) => {
    if (!music) return file.startsWith(`${id}-`) && !file.includes("-nota-");
    if (!file.startsWith(`${page}-nota-`)) return false;
    const numbers = file.slice(`${page}-nota-`.length).match(/^(?:\d+-)*/u)[0].split("-").filter(Boolean);
    return number ? numbers.includes(number) : !numbers.length;
  });
  if (!found) { missingScans.push(id); return null; }
  return found.replace(/\.\w+$/u, "");
}

/** WebP-ի չափերը (public/patarag), որ նկարը բեռնվելիս էջը չցատկի։ */
function webpSize(file) {
  const data = readFileSync(join(ROOT, "public/patarag", `${file}.webp`));
  const chunk = data.toString("ascii", 12, 16);
  if (chunk === "VP8X") return { w: data.readUIntLE(24, 3) + 1, h: data.readUIntLE(27, 3) + 1 };
  if (chunk === "VP8 ") return { w: data.readUInt16LE(26) & 0x3fff, h: data.readUInt16LE(28) & 0x3fff };
  if (chunk === "VP8L") { const bits = data.readUInt32LE(21); return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 }; }
  throw new Error(`${file}.webp. անհայտ ձևաչափ ${chunk}`);
}

const notes = [];
const rebuilt = [];
const grabar = parseLanguage("grabar");
const ashkharhabar = parseLanguage("ashkharhabar");
applyMusic(grabar, "grabar", notes);
applyMusic(ashkharhabar, "ashkharhabar", notes);

/** Տողում միայն ծածուկ աղոթք է (երկու լեզվով էլ բարձրաձայն տեքստ չկա)։ */
const onlySecret = (row) => row?.k === "secret" || (row?.k === "say" && [row.g, row.a].every((side) => !side || side.paras.every((para) => "secret" in para)));
const rows = [];
const unmatched = [];
for (let index = 0; index < PAGES; index += 1) {
  const page = index + 1;
  for (const pair of align(finalize(grabar[index].items), finalize(ashkharhabar[index].items))) {
    const row = compact(pair, page);
    const previous = rows.at(-1);
    // Իրար հաջորդող բացատրությունները՝ մեկ «Ի՞նչ է կատարվում»-ի մեջ
    if (row.k === "explain" && previous?.k === "explain" && previous.page === page) previous.a += `\n\n${row.a}`;
    else if (row.k === "sign" && previous?.k === "sign" && previous.sign === row.sign) continue; // նույն նշանը անընդմեջ (էջի սահմանին)
    else if (onlySecret(row) && onlySecret(previous)) continue; // ծածուկ աղոթքներ անընդմեջ՝ մեկ նշում
    else {
      // Տարբեր նշաններ անընդմեջ՝ միջևում ծածուկ աղոթք է եղել (էջ 15, 47). ցույց տալ նշումը
      if (row.k === "sign" && previous?.k === "sign") rows.push({ k: "secret", page });
      rows.push(row);
    }
    if (!["explain", "sign", "image"].includes(row.k) && (!pair.g || !pair.a)) {
      const item = pair.g ?? pair.a;
      const sample = item.k === "say" ? item.paras.find((para) => para.t)?.t : item.k === "rubric" ? item.lines[0] : item.text;
      unmatched.push(`էջ ${page}: միայն ${pair.g ? "գրաբար" : "աշխարհաբար"} · ${keyOf(item)} · ${(sample ?? "ծածուկ").slice(0, 70)}`);
    }
  }
}

// Ինքնաստուգում. ծածուկ և չասվող տեքստը կայք չի գնում
const shown = new Set(rows.flatMap((row) => [row.g, row.a]).flatMap((side) => side?.paras?.map((para) => para.t) ?? (Array.isArray(side) ? side : [])));
const leaked = [...hiddenLines].filter((line) => !openLines.has(line) && shown.has(line));
if (leaked.length) throw new Error(`Թաքնված տեքստ է ընկել JSON-ի մեջ.\n${leaked.slice(0, 5).join("\n")}`);

// Նոտաները՝ ID → { սկան, անուն } (նույն նոտան կարող է կրկնվել տարբեր էջերում)
// Նոտաները՝ ABC նոտագրությամբ (docs/pataragamatuyc/notes/<ID>.abc), կայքում նկարվում են abcjs-ով։ «%» տողերը՝ մեկնաբանություն
const NOTES = join(SOURCE, "notes");
const noteAbc = (id) => {
  const file = join(NOTES, `${id}.abc`);
  return existsSync(file) ? readFileSync(file, "utf8").split("\n").filter((line) => line.trim() && !line.startsWith("%")).join("\n") : null;
};
const music = {};
for (const row of rows) {
  if (row.k !== "say" || !row.music || music[row.music]) continue;
  const abc = noteAbc(row.music);
  // Նոտաների սկաները կայքում չեն երևում (տիրոջ որոշում, 2026-12-08). միայն ABC նոտագրությունը
  music[row.music] = { file: null, title: musicTitles.get(row.music) ?? "", ...(abc ? { abc } : {}) };
}

// «Որտե՞ղ ենք». ճանաչելի պահերը (վարագույրը՝ ամեն անգամ, ըստ աշխարհաբար տեքստի)
const text = (value) => JSON.stringify(value ?? "");
const LANDMARKS = [
  [(row) => row.k === "say" && row.music === "004", "«Խորհուրդ խորին»"],
  [(row) => row.k === "rubric" && text(row.g).includes("զԱւետարանն Ճաշու"), "Ավետարանի ընթերցում"],
  [(row) => row.k === "h" && row.g === "Հանգանակ Հաւատոյ", "«Հավատամք» (Հանգանակ)"],
  [(row) => row.k === "h" && row.g === "Երգ Սրովբէական", "«Սուրբ, Սուրբ, Սուրբ»"],
  [(row) => row.k === "h" && row.g === "Աղօթք Տէրունական" && row.page > 4, "«Հայր մեր»"],
  [(row) => row.k === "h" && row.g === "Սուրբ Հաղորդութիւն", "Սուրբ Հաղորդություն"],
  [(row) => row.k === "h" && row.g === "Արձակման Աւետարան", "Արձակման Ավետարան"],
  [(row) => row.k === "rubric" && text(row.g).includes("զվարագոյր"), (row) => /[Բբ]աց/u.test(text(row.a)) ? "Վարագույրը բացվում է" : "Վարագույրը փակվում է"],
];
// Կայքում թաքցվողը՝ docs/pataragamatuyc/kayqum-chcucvogh.json (մայր ֆայլերը չեն փոխվում)
const findRow = ({ page, text: part }, what) => {
  // Նշանի տողը (↑, ↘…) գտնվում է իր նշանով
  const index = rows.findIndex((row) => row.page === page && text(row.g ?? row.sign).includes(part));
  if (index < 0) throw new Error(`${what}. էջ ${page}-ում «${part}» տող չկա`);
  return index;
};
const siteRules = JSON.parse(readFileSync(join(SOURCE, "kayqum-chcucvogh.json"), "utf8"));
for (const cut of siteRules.cuts) {
  const from = findRow(cut.from, "Թաքցնելու սկիզբը");
  const to = findRow(cut.to, "Թաքցնելու վերջը");
  if (to <= from) throw new Error(`Թաքցնելու վերջը սկզբից առաջ է. ${cut.why}`);
  rows.splice(from, to - from);
}
// Կայքի համար ավելացվող բացատրություններ (գրքում չկան)՝ նշված տողից հետո
for (const add of siteRules.adds ?? []) {
  const after = findRow(add.after, "Բացատրության տեղը");
  rows.splice(after + 1, 0, { k: "explain", page: add.after.page, a: add.a });
}

// Տիրոջ որոշմամբ (2026-12-06) զգեստավորումից հետո քահանան ասում է Տերունական աղոթքը, ապա սկսվում է Պատարագը։
// Գրքի այս տեղում այն չկա. տեքստը վերցվում է էջ 41-ից (առանց նոտաների), ⚑ Ճշտել քահանայի հետ։
const startRow = findRow({ page: 4, text: "գան առաջի Սրբոյ Սեղանոյն" }, "«Հայր մեր»-ի տեղը");
{
  const lordsPrayer = rows.find((row) => row.k === "say" && row.music === "041-1");
  if (!lordsPrayer) throw new Error("Էջ 41-ի «Հայր մեր»-ը (նոտա 041-1) չի գտնվել");
  const plain = (side, label) => ({ label, paras: side.paras.map(({ t }) => ({ t })) });
  rows.splice(startRow, 0,
    { k: "h", page: 4, level: 1, g: "Աղօթք Տէրունական", a: "Տերունական աղոթք" },
    { k: "say", page: 4, who: "priest", g: plain(lordsPrayer.g, "Քահանայն"), a: plain(lordsPrayer.a, "Քահանան") },
  );
}

const landmarks = [{ row: 0, page: 1, title: "Զգեստավորում" }, { row: startRow, page: 4, title: "Սկիզբ՝ «Հայր մեր»" }];
rows.forEach((row, index) => {
  for (const [test, title] of LANDMARKS) if (test(row)) landmarks.push({ row: index, page: row.page, title: typeof title === "function" ? title(row) : title });
});
if (landmarks.length < 10) throw new Error(`«Որտե՞ղ ենք» ցանկը կարճ է (${landmarks.length}). փոխվե՞լ են վերնագրերը`);

const book = { version: 3, pages: PAGES, music, landmarks, rows };
writeFileSync(OUTPUT, `${JSON.stringify(book)}\n`);
console.log(`patarag-book.json՝ ${rows.length} տող, ${(JSON.stringify(book).length / 1024).toFixed(0)} KB, չզուգակցված՝ ${unmatched.length}, նոտաներ առանց տեքստի՝ ${notes.length}`);
if (report) {
  console.log("\n## Վանկերից վերականգնված գրաբար (⚑ Ճշտել)");
  for (const line of rebuilt) console.log(`- ${line}`);
  console.log("\n## Նոտաներ առանց տեքստի");
  for (const line of notes) console.log(`- ${line}`);
  console.log(`\n## Սկան չունեցող նոտաներ/նկարներ՝ ${[...new Set(missingScans)].join(", ") || "չկան"}`);
  console.log("\n## «Որտե՞ղ ենք»");
  for (const mark of landmarks) console.log(`- էջ ${mark.page}: ${mark.title}`);
  console.log("\n## Չզուգակցված տողեր");
  for (const line of unmatched) console.log(`- ${line}`);
}
