import assert from "node:assert/strict";
import test from "node:test";

import { BOT_GROUPS, BOTS, detectBot } from "../app/utils/bots";

const bot = (agent: string) => detectBot(agent)?.id ?? null;

test("Հայտնի ռոբոտները ճանաչվում են անունով", () => {
  assert.equal(bot("Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.204 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"), "googlebot");
  assert.equal(bot("Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)"), "bingbot");
  assert.equal(bot("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)"), "gptbot");
  assert.equal(bot("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot"), "chatgpt-user");
  assert.equal(bot("Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)"), "claudebot");
  assert.equal(bot("Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)"), "yandex");
  assert.equal(bot("TelegramBot (like TwitterBot)"), "telegram");
  assert.equal(bot("facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)"), "facebook");
  assert.equal(bot("Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)"), "ahrefs");
  assert.equal(bot("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0.0.0 Safari/537.36"), "headless");
  assert.equal(bot("curl/8.4.0"), "scripts");
  assert.equal(bot(""), "scripts");
  assert.equal(bot("Mozilla/5.0 (compatible; SomeNewCrawler/1.0)"), "other");
});

test("Մարդկանց բրաուզերները ռոբոտ չեն", () => {
  for (const agent of [
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Linux; Android 10; CUBOT P40) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/470.0]",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 340.0",
    "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 Telegram-Android/11.5.3",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 YaBrowser/24.10 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
  ]) assert.equal(bot(agent), null, agent);
});

test("Ամեն ռոբոտ ունի խումբ և եզակի id", () => {
  const ids = BOTS.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const entry of BOTS) assert.ok(entry.group in BOT_GROUPS, entry.id);
});
