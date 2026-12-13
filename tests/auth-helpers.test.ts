import assert from "node:assert/strict";
import test from "node:test";

import { constantTimeEqual, readCookie, toHex } from "../app/auth/auth-helpers";

test("toHex. ամեն բայթը՝ երկու փոքրատառ նիշ", () => {
  assert.equal(toHex(new Uint8Array([0, 15, 16, 255])), "000f10ff");
  assert.equal(toHex(new Uint8Array([])), "");
});

test("constantTimeEqual. նույն տողը՝ այո, տարբեր կամ տարբեր երկարության՝ ոչ", () => {
  assert.equal(constantTimeEqual("abc123", "abc123"), true);
  assert.equal(constantTimeEqual("abc123", "abc124"), false);
  assert.equal(constantTimeEqual("abc", "abcd"), false);
  assert.equal(constantTimeEqual("", ""), true);
});

test("readCookie. գտնում է ըստ անվան, արժեքում «=» կարող է լինել", () => {
  const request = new Request("https://example.test/", { headers: { cookie: "a=1; session=x.y=z; b=" } });
  assert.equal(readCookie(request, "session"), "x.y=z");
  assert.equal(readCookie(request, "b"), "");
  assert.equal(readCookie(request, "missing"), null);
  assert.equal(readCookie(new Request("https://example.test/"), "a"), null);
});

// Ինչ է անում այս ֆայլը. ստուգում է մուտքի ընդհանուր օգնականները (app/auth/auth-helpers.ts)։ Աշխատում է `pnpm test`-ով։
