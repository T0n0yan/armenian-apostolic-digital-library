// Բոտի պատասխանների մուտքի կետ. մասերը՝ app/data/telegram-bot-replies/ թղթապանակում (`telegram`, `answer`, `group-welcome`, `webhook`)։
export { callTelegram, notifyPlacesTeam, webhookSecret } from "./telegram-bot-replies/telegram.server";
export { answerUpdate } from "./telegram-bot-replies/answer.server";
export { GROUP_WELCOME, readGroupWelcome, saveGroupWelcome, postGroupWelcome } from "./telegram-bot-replies/group-welcome.server";
export { WEBHOOK_UPDATES, connectBot, ensureWebhookUpdates, botStatus } from "./telegram-bot-replies/webhook.server";

// Ինչ է անում այս ֆայլը. մեկ տեղից տալիս է Telegram բոտի բոլոր գործողությունները (պատասխաններ, ողջույն, webhook)։
// Կանչում են app/routes/telegram-webhook.ts, app/routes/admin.tsx, app/data/place-web.server.ts, workers/app.ts և թեստերը։
