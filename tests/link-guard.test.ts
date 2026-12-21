import assert from "node:assert/strict";
import test from "node:test";

import { checkSite } from "../app/data/link-guard.server";
import { externalLinks, looksParked, pageRedirect, problemKey, siteOf, urlsInJsonText, urlsInText } from "../app/utils/link-guard";

test("հղումները տեքստից և Telegram-ի JSON-ից", () => {
  assert.deepEqual(urlsInText("Տես https://qahana.am/am/holiday/1, (http://archive.org/x)։"), ["https://qahana.am/am/holiday/1", "http://archive.org/x"]);
  const text = "Կայքը՝ armchurch.info և հղում";
  const json = JSON.stringify({ text, entities: [{ type: "url", offset: text.indexOf("armchurch"), length: 14 }, { type: "text_link", offset: text.indexOf("հղում"), length: 5, url: "https://www.bible.com/bible/1" }] });
  assert.deepEqual(urlsInJsonText(json).sort(), ["http://armchurch.info", "https://www.bible.com/bible/1"]);
});

test("կայքի անունը և բաց թողնվողները", () => {
  assert.equal(siteOf("web.archive.org"), "archive.org");
  assert.equal(siteOf("mfa.gov.am"), "mfa.gov.am");
  assert.equal(siteOf("armchurch.info"), "armchurch.info");
  assert.deepEqual(externalLinks(["https://apostolic.am/x", "https://t.me/armenian_apostolic_church/5", "https://www.qahana.am/a", "https://www.qahana.am/a"]), [{ url: "https://www.qahana.am/a", domain: "qahana.am" }]);
});

test("վաճառվող և անպատշաճ էջերը", () => {
  assert.ok(looksParked("<h1>This domain is for sale!</h1>"));
  assert.ok(looksParked("<title>Free porn videos</title>"));
  assert.ok(!looksParked("<h1>Հայ Առաքելական Եկեղեցի</h1><p>Սուրբ Պատարագ</p>"));
  // wikimedia.org-ի CSS-ը (սխալ նշում staging-ում, 2026-12-21)
  assert.ok(!looksParked("<style>:root{--font-size-xxx-large:1.75rem}</style><h1>Wikimedia</h1><a class='btn-xxx'>x</a>"));
  assert.ok(looksParked("<title>XXX videos</title><style>a{}</style>"));
  assert.equal(pageRedirect(`<meta http-equiv="refresh" content="0; url=https://spam.example/">`, "https://a.am/"), "https://spam.example/");
});

test("խնդիր է միայն չհաստատվածը կամ փոխվածը", () => {
  assert.equal(problemKey({ approved: 0, approved_target: "", status: "ok", target: "" }), "unapproved");
  assert.equal(problemKey({ approved: 1, approved_target: "", status: "ok", target: "" }), "");
  assert.equal(problemKey({ approved: 1, approved_target: "", status: "redirect", target: "spam.example" }), "redirect:spam.example");
  assert.equal(problemKey({ approved: 1, approved_target: "new.am", status: "redirect", target: "new.am" }), "");
  assert.equal(problemKey({ approved: 1, approved_target: "#parked", status: "parked", target: "" }), "");
  assert.equal(problemKey({ approved: 1, approved_target: "#unreachable", status: "redirect", target: "spam.example" }), "redirect:spam.example");
  assert.equal(problemKey({ approved: 1, approved_target: "", status: "unreachable", target: "" }), "unreachable");
});

const respond = (status: number, body = "", location?: string) => new Response(body, { status, headers: location ? { location } : {} });

test("ստուգում. ուրիշ կայք վերահղումը նշվում է, նույն կայքի ներսինը՝ ոչ", async () => {
  const pages: Record<string, Response> = {
    "https://armchurch.info/": respond(301, "", "https://hot-videos.example/landing"),
    "https://qahana.am/": respond(301, "", "https://www.qahana.am/am"),
    "https://www.qahana.am/am": respond(200, "<h1>Քահանա</h1>"),
  };
  const get = async (url: string) => { const page = pages[url]; if (!page) throw new Error("DNS lookup failed"); return page; };
  assert.deepEqual(await checkSite("armchurch.info", get), { status: "redirect", target: "hot-videos.example", detail: "https://hot-videos.example/landing" });
  assert.equal((await checkSite("qahana.am", get)).status, "ok");
  assert.equal((await checkSite("gone.am", get)).status, "unreachable");
});

test("ստուգում. վաճառվող էջ և http-ով հին կայք", async () => {
  const get = async (url: string) => {
    if (url === "https://old.am/") throw new Error("TLS");
    if (url === "http://old.am/") return respond(200, "<p>Հին կայք</p>");
    return respond(200, "<p>Buy this domain</p>");
  };
  assert.equal((await checkSite("old.am", get)).status, "ok");
  assert.equal((await checkSite("sold.am", get)).status, "parked");
});
