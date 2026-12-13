/** Համաժամեցման (cloud-import, diagnose-topic) կարգավորումները՝ միայն այն, ինչ իրոք օգտագործվում է։ */
export type BridgeConfig = {
  adapter: "gramjs" | "mock";
  allowedChatIds: string[];
  contentChatId: string;
  apiId: number | null;
  apiHash: string | null;
  session: string | null;
};

export function activeContentChatIds(config: Pick<BridgeConfig, "contentChatId">) {
  return [config.contentChatId];
}

export function readBridgeConfig(environment: NodeJS.ProcessEnv = process.env): BridgeConfig {
  const adapter = environment.TELEGRAM_BRIDGE_ADAPTER === "mock" ? "mock" : "gramjs";
  const configuredChatIds = (environment.TELEGRAM_ALLOWED_CHAT_IDS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (configuredChatIds.some((value) => !/^-?\d{1,20}$/u.test(value))) {
    throw new Error("TELEGRAM_ALLOWED_CHAT_IDS contains an invalid Telegram chat ID.");
  }
  const allowedChatIds = [...new Set(configuredChatIds)];
  const configuredContentChatId = environment.TELEGRAM_CONTENT_CHAT_ID?.trim() ?? "";
  if (configuredContentChatId && !/^-?\d{1,20}$/u.test(configuredContentChatId)) {
    throw new Error("TELEGRAM_CONTENT_CHAT_ID contains an invalid Telegram chat ID.");
  }
  const contentChatId = configuredContentChatId || (allowedChatIds.length === 1 ? allowedChatIds[0] : "");
  const apiId = Number(environment.TELEGRAM_API_ID);
  const config: BridgeConfig = {
    adapter,
    allowedChatIds,
    contentChatId,
    apiId: Number.isSafeInteger(apiId) && apiId > 0 ? apiId : null,
    apiHash: environment.TELEGRAM_API_HASH?.trim() || null,
    session: environment.TELEGRAM_SESSION?.trim() || null,
  };
  if (config.allowedChatIds.length === 0) throw new Error("TELEGRAM_ALLOWED_CHAT_IDS is required.");
  if (!config.contentChatId) {
    throw new Error("TELEGRAM_CONTENT_CHAT_ID is required when more than one Telegram chat is allowlisted.");
  }
  if (!config.allowedChatIds.includes(config.contentChatId)) {
    throw new Error("TELEGRAM_CONTENT_CHAT_ID must be included in TELEGRAM_ALLOWED_CHAT_IDS.");
  }
  if (adapter === "gramjs" && (!config.apiId || !config.apiHash || !config.session)) {
    throw new Error("Teleproto requires TELEGRAM_API_ID, TELEGRAM_API_HASH and TELEGRAM_SESSION.");
  }
  return config;
}

// Ինչ է անում այս ֆայլը. կարդում և ստուգում է Telegram-ից համաժամեցման կարգավորումները (խմբի id, Telegram-ի մուտքի տվյալներ)։
// Կանչում են cloud-import.ts-ը (Cloud sync) և diagnose-topic.ts-ը։ Bridge սերվերի կարգավորումները (գաղտնաբառ, port,
// մեդիայի սահմաններ) հանված են. սերվերն ինքը ջնջված է (Դ1)։
