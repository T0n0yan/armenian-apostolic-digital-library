import type { ChatSide, ChatWhere, ServerEvent } from "../../app/utils/private-chat";

/** Ամեն socket-ին կցված. ով է, որտեղ է (չատում թե կայքի այլ էջում) և արդյոք էջը էկրանին է։ */
export type Attachment = { side: ChatSide; userId: string; visible: boolean; where: ChatWhere; revoked?: boolean; at?: number };
/**
 * Էջը 25 վայրկյանը մեկ «ping» է ուղարկում։ Եթե այսքան ժամանակ ոչինչ չի եկել, կապը «մեռած» է
 * (հեռախոսը փակել է էջը առանց կապը փակելու). այն չի հաշվվում լույսի համար և փակվում է։
 */
const ALIVE_MS = 90_000;
export const SWEEP_MS = 60_000;

/** Կապը կենդա՞նի է. վերջին «ping»-ը (ավտոմատ պատասխան) կամ վերջին իրադարձությունը՝ ALIVE_MS-ից ոչ հին։ */
export function isAlive(ctx: DurableObjectState, socket: WebSocket, now = Date.now()) {
  const me = socket.deserializeAttachment() as Attachment | null;
  const pinged = ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? 0;
  return now - Math.max(pinged, me?.at ?? 0) < ALIVE_MS;
}

/** Այս կողմի կենդանի, չհանված կապերը (except-ից բացի)։ */
export function socketsOf(ctx: DurableObjectState, side: ChatSide, except?: WebSocket) {
  return ctx.getWebSockets(side).filter((socket) => socket !== except && isAlive(ctx, socket))
    .map((socket) => socket.deserializeAttachment() as Attachment | null)
    .filter((value): value is Attachment => Boolean(value) && !value?.revoked);
}

/** Բոլորին (side չկա) կամ միայն մեկ կողմին։ */
export function sendAll(ctx: DurableObjectState, event: ServerEvent, side?: ChatSide) {
  const text = JSON.stringify(event);
  for (const socket of side ? ctx.getWebSockets(side) : ctx.getWebSockets()) { try { socket.send(text); } catch { /* փակվում է */ } }
}

/** Շատ արագ է՞. 10 վայրկյանում 20-ից ավելի ուղարկում (ժամերը պահվում են recent-ում, հիշողությունում)։ */
export function tooFast(recent: Map<ChatSide, number[]>, side: ChatSide) {
  const now = Date.now();
  const times = (recent.get(side) ?? []).filter((time) => now - time < 10_000);
  times.push(now);
  recent.set(side, times);
  return times.length > 20;
}

// Ինչ է անում այս ֆայլը. անձնական չատի բաց կապերը (WebSocket)՝ ով է կապված, կենդանի՞ է, ուղարկել բոլորին, և շատ արագ ուղարկելու սահմանը։
// Կանչում է workers/chat-room.ts-ը։
