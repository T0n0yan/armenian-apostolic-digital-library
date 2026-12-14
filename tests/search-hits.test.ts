import assert from "node:assert/strict";
import test from "node:test";

import { MOCK_CHAT_ID, MOCK_TELEGRAM_POSTS } from "../services/telegram-bridge/src/mock-adapter";
import { createTopicCategoryId, createTopicSlug, isBridgeSearchHit } from "../shared/telegram-bridge-contract";
import { createSearchableTelegramDocument, matchSearchableTelegramDocument, matchSearchableText, parseTelegramSearchQuery } from "../shared/telegram-search";

const MOCK_TOPIC_SLUG = createTopicSlug(MOCK_CHAT_ID, 700);
const MOCK_TOPIC_ID = createTopicCategoryId(MOCK_CHAT_ID, 700);

test("search hits preserve bounded original UTF-16 spans for exact, transliterated, fuzzy, and emoji text", () => {
  const richPost = { ...MOCK_TELEGRAM_POSTS.find((post) => post.messageId === 112)!, categoryId: MOCK_TOPIC_ID, categoryName: "Աղոթքներ", categorySlug: MOCK_TOPIC_SLUG };
  const richMatch = matchSearchableTelegramDocument(createSearchableTelegramDocument(richPost), parseTelegramSearchQuery("Թավ"));
  assert.equal(richMatch?.hit?.blockId, "block-1");
  assert.equal(richMatch?.hit?.source, "content");
  assert.equal(richMatch?.hit?.snippet.slice(richMatch.hit.snippetMatchStart, richMatch.hit.snippetMatchStart + richMatch.hit.snippetMatchLength), "Թավ");
  assert.ok((richMatch?.hit?.snippet.length ?? 0) <= 262);

  const emoji = matchSearchableText("🙏 Սաղմոս 12 — խաղաղություն", parseTelegramSearchQuery("խաղաղ"));
  assert.equal("🙏 Սաղմոս 12 — խաղաղություն".slice(emoji!.hit!.start, emoji!.hit!.start + emoji!.hit!.length), "խաղաղ");
  assert.equal(emoji?.hit?.start, 15, "hit offset must use original UTF-16 code units after a surrogate pair");
  const normalizedArmenian = matchSearchableText("Տե՛ր, խաղաղություն", parseTelegramSearchQuery("տեր"));
  assert.equal(normalizedArmenian?.hit?.start, 0);
  assert.equal(normalizedArmenian?.hit?.length, "Տե՛ր".length);

  const transliteration = matchSearchableText("Սաղմոս 12", parseTelegramSearchQuery("saxmos"));
  assert.equal(transliteration?.scoreCategory, "transliteration");
  assert.equal(transliteration?.hit?.length, "Սաղմոս".length);
  const fuzzy = matchSearchableText("Bacat Caffe", parseTelegramSearchQuery("Bacar"));
  assert.equal(fuzzy?.scoreCategory, "fuzzy");
  assert.equal(fuzzy?.hit?.snippet.slice(fuzzy.hit.snippetMatchStart, fuzzy.hit.snippetMatchStart + fuzzy.hit.snippetMatchLength), "Bacat");
  assert.equal(isBridgeSearchHit(fuzzy?.hit), true);
  assert.equal(isBridgeSearchHit({ ...fuzzy?.hit, blockId: "../../unsafe" }), false);
  assert.equal(isBridgeSearchHit({ ...fuzzy?.hit, start: 99_999 }), false);
});

// Ինչ է անում այս ֆայլը. ստուգում է, որ որոնման արդյունքի նշված հատվածները ճիշտ տեղում են (ճշգրիտ, տառադարձված,
// մոտավոր, emoji)։ Աշխատում է `pnpm test`-ով (scripts/check.sh)։
