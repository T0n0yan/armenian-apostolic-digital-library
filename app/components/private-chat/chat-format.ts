import type { ChatMessage, ChatReply, ChatStatus } from "../../utils/private-chat";

export type Pending = { clientId: string; kind: ChatMessage["kind"]; body: string; at: number; preview?: string; replyTo?: ChatReply | null };

const MONTHS = ["հունվարի", "փետրվարի", "մարտի", "ապրիլի", "մայիսի", "հունիսի", "հուլիսի", "օգոստոսի", "սեպտեմբերի", "հոկտեմբերի", "նոյեմբերի", "դեկտեմբերի"];
const pad = (value: number) => String(value).padStart(2, "0");
export const timeOf = (at: number) => { const date = new Date(at); return `${pad(date.getHours())}:${pad(date.getMinutes())}`; };
const dayKey = (at: number) => new Date(at).toDateString();
export function dayLabel(at: number) {
  const date = new Date(at);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Այսօր";
  if (date.toDateString() === new Date(Date.now() - 86_400_000).toDateString()) return "Երեկ";
  return `${date.getDate()} ${MONTHS[date.getMonth()]}${date.getFullYear() === today.getFullYear() ? "" : ` ${date.getFullYear()}`}`;
}
export function lastSeenLabel(at: number | null) {
  if (!at) return "";
  const day = dayLabel(at);
  return `վերջին անգամ՝ ${day === "Այսօր" ? "" : `${day.toLowerCase()}, `}${timeOf(at)}`;
}
export const duration = (seconds: number) => `${Math.floor(seconds / 60)}:${pad(Math.floor(seconds % 60))}`;

export const STATUS_TEXT: Record<ChatStatus, string> = { chat: "չատում է", app: "կայքում է", away: "" };

export function merge(list: ChatMessage[], add: ChatMessage[]) {
  const byId = new Map(list.map((message) => [message.id, message]));
  for (const message of add) byId.set(message.id, message);
  return [...byId.values()].sort((left, right) => left.id - right.id);
}

export function toReply(message: ChatMessage): ChatReply {
  return { id: message.id, side: message.side, kind: message.kind, body: message.body.slice(0, 200), deleted: message.deleted };
}
export function replyText(reply: ChatReply) {
  if (reply.deleted) return "Նամակը ջնջված է";
  if (reply.kind === "image") return "📷 Նկար";
  if (reply.kind === "audio") return "🎙 Ձայնային հաղորդագրություն";
  return reply.body.replace(/\s+/gu, " ");
}

/** Նկարը՝ փոքրացված (առավելագույնը 1600 px, JPEG), որ արագ գնա։ GIF-ը՝ ինչպես կա։ */
export async function prepareImage(file: File): Promise<{ blob: Blob; w: number; h: number }> {
  if (file.type !== "image/gif") {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
      if (blob) return { blob, w: canvas.width, h: canvas.height };
    } catch { /* բրաուզերը չի կարողացել կարդալ. ուղարկում ենք ինչպես կա */ }
  }
  return { blob: file, w: 0, h: 0 };
}

export function recorderType() {
  if (typeof MediaRecorder === "undefined") return null;
  return ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"].find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}

export type ChatRow = { kind: "day"; key: string; label: string } | { kind: "message"; message: ChatMessage } | { kind: "pending"; item: Pending };

/** Նամակներն ու ուղարկվողները՝ մեկ շարքով, ամեն նոր օրից առաջ՝ օրվա պիտակ։ */
export function buildRows(messages: ChatMessage[], pending: Pending[]) {
  const rows: ChatRow[] = [];
  let lastDay = "";
  for (const entry of [...messages.map((message) => ({ at: message.at, row: { kind: "message", message } as ChatRow })), ...pending.map((item) => ({ at: item.at, row: { kind: "pending", item } as ChatRow }))]) {
    const key = dayKey(entry.at);
    if (key !== lastDay) { rows.push({ kind: "day", key, label: dayLabel(entry.at) }); lastDay = key; }
    rows.push(entry.row);
  }
  return rows;
}

export const iconButton = "grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-muted";

// Ինչ է անում այս ֆայլը. անձնական չատի (/namak) օգնականներ՝ ժամ/օր, նամակների միավորում, պատասխանի տեքստ,
// նկարի փոքրացում և ձայնագրման ձևաչափ։ Օգտագործում են private-chat.tsx-ը և այս թղթապանակի մասերը։
