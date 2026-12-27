import assert from "node:assert/strict";
import test, { after, before } from "node:test";

import { formPost, SITE, startLibraryWorker, type LibraryWorker } from "./library-worker";

let site: LibraryWorker;
let owner = "";
before(async () => {
  site = await startLibraryWorker();
  owner = await site.signIn(70001);
  await site.database.prepare("UPDATE app_users SET role = 'admin' WHERE id = 'telegram:70001'").run();
  await site.database.prepare("INSERT INTO admin_access(user_id,owner,permissions) VALUES ('telegram:70001',1,'[]')").run();
});
after(() => site?.stop());

const topic = (path: string) => `/api/church-v3-topic?path=${encodeURIComponent(path)}`;

test("sitemap-ի բոլոր /church էջերը բացվում են, տեքստերում դրսի հղում և ներքին նշում չկա", async () => {
  const map = (await site.page("/sitemap.xml")).html;
  const paths = [...new Set([...map.matchAll(/<loc>https?:\/\/[^/]+(\/church[^<]*)<\/loc>/gu)].map((match) => match[1]))];
  assert.ok(paths.length > 40, `միայն ${paths.length} էջ`);
  for (let at = 0; at < paths.length; at += 8) await Promise.all(paths.slice(at, at + 8).map(async (path) => {
    const page = await site.page(path);
    assert.equal(page.status, 200, path);
    assert.equal((page.html.match(/<h1[\s>]/gu) ?? []).length, 1, `${path}. մեկ h1`);
    const text = JSON.stringify(await site.json(topic(path)));
    assert.doesNotMatch(text, /https?:\/\//u, path);
    assert.doesNotMatch(text, /"(?:check|reviewed)":/u, path);
  }));
});

test("վնասված և հին հասցեները սերվերի սխալ չեն տալիս", async () => {
  for (const path of ["/api/church-v3-topic?path=http://[", "/api/church-v3-topic", "/church/v3/__proto__", "/church/constructor", "/church/v1", "/church/rites/%E0%A4%A", "/church/calendar?year=99999", "/church/a/b/c"]) {
    assert.ok(await site.status(path, { redirect: "manual" }) < 500, path);
  }
  assert.equal(await site.status("/church/v1", { redirect: "manual" }), 404);
});

test("ընթերցողի հարցերը. մի քանի տարբեր հարց կարելի է, կրկնվածը մեկ անգամ է պահվում", async () => {
  const count = async () => (await site.database.prepare("SELECT COUNT(*) AS n FROM question_submissions").first<{ n: number }>())!.n;
  const send = (fields: Record<string, string>, origin = SITE) => site.fetch("/church/questions.data", { method: "POST", headers: { origin, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields) }).then((reply) => reply.text());
  await send({ question: "Կարո՞ղ եմ մկրտվել պահքին" });
  await send({ question: "Քանի՞ քավոր է պետք" });
  await send({ question: "Ե՞րբ է մատաղը" });
  assert.equal(await count(), 3);
  await send({ question: "Ե՞րբ է մատաղը" });
  await send({ question: "այո" });
  await send({ question: "Ռոբոտի հարց է սա", website: "spam" });
  await send({ question: "Ուրիշ կայքից եկած հարց" }, "https://evil.test").catch(() => "");
  assert.equal(await count(), 3);
});

test("բաժինը պահոցից է գալիս, տիրոջ ուղղումից հետո՝ անմիջապես նորը", async () => {
  const state = async () => (await site.page("/church/etiquette")).headers.get("server-timing") ?? "";
  await state();
  assert.match(await state(), /desc="hit"/u);
  assert.equal(await site.status("/admin/texts/section:conduct", formPost(owner, { title: "Տիրոջ նոր վերնագիրը" })) < 400, true);
  const page = await site.page("/church/etiquette");
  assert.match(page.headers.get("server-timing") ?? "", /desc="miss"/u);
});

// Ինչ է անում այս ֆայլը. իրական Worker-ով ստուգում է «Կարգեր և վարքեր»-ի էջերը, հարցի ձևը, վնասված հասցեները և պահոցը։
