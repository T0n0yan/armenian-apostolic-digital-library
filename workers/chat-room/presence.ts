import { otherSide, shouldNotifyPresence, statusOf, type ChatPresence, type ChatSide, type ChatStatus } from "../../app/utils/private-chat";
import { notifyPresence, type ChatEnv } from "./notify";
import { sendAll, socketsOf } from "./sockets";
import { getState, setState } from "./state";

/** Կողմի վիճակը՝ չատում է, կայքում է, թե բացակա (except կապը չհաշված)։ */
export function sideStatus(ctx: DurableObjectState, side: ChatSide, except?: WebSocket): ChatStatus {
  return statusOf(socketsOf(ctx, side, except));
}

export function presenceOf(ctx: DurableObjectState, sql: SqlStorage, side: ChatSide, except?: WebSocket): ChatPresence {
  const status = sideStatus(ctx, side, except);
  return { status, lastSeen: status === "away" ? Number(getState(sql, `seen_${side}`) ?? 0) || null : null };
}

/** Այս կողմի վիճակը փոխվե՞լ է. եթե այո, մյուսին հայտնել (փակելիս՝ «վերջին անգամ»-ը պահել)։ */
export function presenceChanged(ctx: DurableObjectState, sql: SqlStorage, env: ChatEnv, side: ChatSide, closing?: WebSocket) {
  const status = sideStatus(ctx, side, closing);
  const previous = getState(sql, `status_${side}`);
  if (previous === status) return;
  // Սառան (b) եկավ կայք. տիրոջը՝ լուռ ծանուցում (եթե տերը հիմա չատում չէ և անջատած չէ)։
  if (side === "b" && getState(sql, "presence_notify_a") !== "0" && sideStatus(ctx, "a") !== "chat"
    && shouldNotifyPresence(previous, status, Number(getState(sql, "seen_b") ?? 0) || null, Number(getState(sql, "presence_at") ?? 0) || null)) {
    setState(sql, "presence_at", String(Date.now()));
    ctx.waitUntil(notifyPresence(sql, env).catch((error: unknown) => console.error("presence notify", error instanceof Error ? error.message : "failed")));
  }
  if (status === "away") setState(sql, `seen_${side}`, String(Date.now()));
  setState(sql, `status_${side}`, status);
  sendAll(ctx, { type: "presence", presence: presenceOf(ctx, sql, side, closing) }, otherSide(side));
}

// Ինչ է անում այս ֆայլը. անձնական չատի «լույսը»՝ ով է չատում, կայքում կամ բացակա, և փոփոխության մասին հայտնելը։
// Կանչում է workers/chat-room.ts-ը։
