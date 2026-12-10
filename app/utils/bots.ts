/**
 * Ռոբոտների ճանաչումը ըստ User-Agent-ի. ադմինի «Ռոբոտներ» բլոկի և իրական այցելուներին ռոբոտներից
 * տարբերելու համար։ Առաջինը համընկնողն է հաղթում, ուստի կոնկրետները՝ ընդհանուրից առաջ։
 */
export type BotGroup = "search" | "ai" | "preview" | "seo" | "other";

export const BOT_GROUPS: Record<BotGroup, string> = {
  search: "Որոնողական համակարգեր",
  ai: "Արհեստական բանականություն (AI)",
  preview: "Հղման նախադիտում (Telegram, Facebook…)",
  seo: "SEO և վերլուծական ծառայություններ",
  other: "Այլ ռոբոտներ",
};

type Bot = { id: string; name: string; group: BotGroup; pattern: RegExp };

export const BOTS: Bot[] = [
  // AI
  { id: "gptbot", name: "GPTBot (OpenAI, ուսուցում)", group: "ai", pattern: /GPTBot/i },
  { id: "chatgpt-user", name: "ChatGPT (պատասխանի համար)", group: "ai", pattern: /ChatGPT-User/i },
  { id: "oai-searchbot", name: "ChatGPT Search", group: "ai", pattern: /OAI-SearchBot/i },
  { id: "claudebot", name: "ClaudeBot (Anthropic, ուսուցում)", group: "ai", pattern: /ClaudeBot|anthropic-ai/i },
  { id: "claude-user", name: "Claude (պատասխանի համար)", group: "ai", pattern: /Claude-User|Claude-SearchBot|Claude-Web/i },
  { id: "perplexity", name: "Perplexity", group: "ai", pattern: /Perplexity/i },
  { id: "gemini", name: "Google Gemini / AI", group: "ai", pattern: /Google-Extended|GoogleOther|Gemini|Google-CloudVertexBot/i },
  { id: "meta-ai", name: "Meta AI", group: "ai", pattern: /meta-externalagent|meta-externalfetcher/i },
  { id: "bytespider", name: "Bytespider (TikTok)", group: "ai", pattern: /Bytespider/i },
  { id: "ccbot", name: "Common Crawl", group: "ai", pattern: /CCBot/i },
  { id: "amazonbot", name: "Amazonbot (Alexa)", group: "ai", pattern: /Amazonbot/i },
  { id: "applebot", name: "Applebot (Siri, Spotlight)", group: "search", pattern: /Applebot/i },
  { id: "cohere", name: "Cohere", group: "ai", pattern: /cohere-ai|cohere-training/i },
  { id: "mistral", name: "Mistral", group: "ai", pattern: /MistralAI/i },
  { id: "deepseek", name: "DeepSeek", group: "ai", pattern: /DeepSeek/i },
  { id: "youbot", name: "You.com", group: "ai", pattern: /YouBot/i },
  { id: "diffbot", name: "Diffbot", group: "ai", pattern: /Diffbot/i },
  // Որոնողական
  { id: "googlebot", name: "Google", group: "search", pattern: /Googlebot|Google-InspectionTool|Storebot-Google|AdsBot-Google|Mediapartners-Google|APIs-Google/i },
  { id: "bingbot", name: "Bing (Microsoft, նաև Copilot)", group: "search", pattern: /bingbot|BingPreview|msnbot|adidxbot/i },
  { id: "yandex", name: "Yandex", group: "search", pattern: /Yandex\w*Bot|YandexMetrika/i },
  { id: "duckduckgo", name: "DuckDuckGo", group: "search", pattern: /DuckDuckBot|DuckAssistBot/i },
  { id: "baidu", name: "Baidu", group: "search", pattern: /Baiduspider/i },
  { id: "yahoo", name: "Yahoo", group: "search", pattern: /Slurp/i },
  { id: "petalbot", name: "Petal (Huawei)", group: "search", pattern: /PetalBot/i },
  { id: "seznam", name: "Seznam", group: "search", pattern: /SeznamBot/i },
  { id: "naver", name: "Naver", group: "search", pattern: /Yeti\//i },
  { id: "mailru", name: "Mail.ru", group: "search", pattern: /Mail\.RU_Bot/i },
  { id: "qwant", name: "Qwant", group: "search", pattern: /Qwantify|QwantBot/i },
  { id: "brave", name: "Brave Search", group: "search", pattern: /Bravebot/i },
  // Հղման նախադիտում
  { id: "telegram", name: "Telegram", group: "preview", pattern: /TelegramBot/i },
  { id: "facebook", name: "Facebook / Instagram", group: "preview", pattern: /facebookexternalhit|facebookcatalog|Facebot/i },
  { id: "whatsapp", name: "WhatsApp", group: "preview", pattern: /WhatsApp/i },
  { id: "twitter", name: "X (Twitter)", group: "preview", pattern: /Twitterbot/i },
  { id: "linkedin", name: "LinkedIn", group: "preview", pattern: /LinkedInBot/i },
  { id: "slack", name: "Slack", group: "preview", pattern: /Slackbot|Slack-ImgProxy/i },
  { id: "discord", name: "Discord", group: "preview", pattern: /Discordbot/i },
  { id: "viber", name: "Viber", group: "preview", pattern: /Viber/i },
  { id: "skype", name: "Skype / Teams", group: "preview", pattern: /SkypeUriPreview|MicrosoftPreview/i },
  { id: "pinterest", name: "Pinterest", group: "preview", pattern: /Pinterestbot/i },
  { id: "vk", name: "VK", group: "preview", pattern: /vkShare/i },
  { id: "google-preview", name: "Google (հղման նախադիտում, Chat)", group: "preview", pattern: /Google-PageRenderer|GoogleImageProxy|Google-Read-Aloud/i },
  // SEO
  { id: "ahrefs", name: "Ahrefs", group: "seo", pattern: /AhrefsBot|AhrefsSiteAudit/i },
  { id: "semrush", name: "Semrush", group: "seo", pattern: /SemrushBot|SiteAuditBot/i },
  { id: "majestic", name: "Majestic", group: "seo", pattern: /MJ12bot/i },
  { id: "moz", name: "Moz", group: "seo", pattern: /DotBot|rogerbot/i },
  { id: "dataforseo", name: "DataForSEO", group: "seo", pattern: /DataForSeoBot/i },
  { id: "serpstat", name: "Serpstat", group: "seo", pattern: /serpstatbot/i },
  { id: "lighthouse", name: "Google PageSpeed / Lighthouse", group: "seo", pattern: /Lighthouse|PageSpeed|GTmetrix|Pingdom|UptimeRobot/i },
  { id: "archive", name: "Internet Archive", group: "other", pattern: /archive\.org_bot|ia_archiver/i },
  // Ընդհանուր նշաններ
  { id: "headless", name: "Ավտոմատ բրաուզեր (headless)", group: "other", pattern: /HeadlessChrome|PhantomJS|Puppeteer|Playwright|Selenium/i },
  { id: "scripts", name: "Ծրագրեր (curl, python…)", group: "other", pattern: /^(curl|wget|python|python-requests|aiohttp|Go-http-client|node-fetch|axios|okhttp|Java|libwww|Scrapy|HTTPie)|\bScrapy\b/i },
  // «bot»՝ միայն որպես առանձին բառ կամ «…bot/1.0», որ «CUBOT» հեռախոսը ռոբոտ չհամարվի։
  { id: "other", name: "Այլ ռոբոտ", group: "other", pattern: /bot\/|bot;|bot\)|[\s;(+_-]bot\b|crawler|spider|crawl|scraper|fetcher/i },
];

const BY_ID = new Map(BOTS.map((bot) => [bot.id, bot]));

/** Ռոբոտը (կամ null, եթե մարդու բրաուզեր է)։ Դատարկ User-Agent-ը նույնպես ռոբոտ է։ */
export function detectBot(userAgent: string | null | undefined): Bot | null {
  const agent = (userAgent ?? "").trim();
  if (!agent) return BY_ID.get("scripts") ?? null;
  return BOTS.find((bot) => bot.pattern.test(agent)) ?? null;
}

export function botInfo(id: string): { name: string; group: BotGroup } {
  const bot = BY_ID.get(id);
  return bot ? { name: bot.name, group: bot.group } : { name: id, group: "other" };
}

/** Ադմինի թվերը. ամեն ռոբոտի էջերը՝ այսօր, 7 օր, 30 օր, ամբողջը, և վերջին այցը։ */
export type BotStats = {
  rows: Array<{ bot: string; today: number; week: number; month: number; total: number; lastDay: string }>;
  days: Array<{ day: string; hits: number }>;
  since: string | null;
};
