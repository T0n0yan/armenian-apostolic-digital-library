import type { Dispatch, RefObject, SetStateAction } from "react";

import { CHAT_UPLOAD_PATH, FILE_MAX, type ChatMessage } from "../../utils/private-chat";
import { merge, prepareImage, toReply, type Pending } from "./chat-format";
import { useVoiceRecorder } from "./use-voice-recorder";

/** Նկար, ձայնային նամակ և ֆոն ուղարկելը (/namak/upload)։ Մինչ պատասխանը՝ նամակը «ուղարկվում է» վիճակում է։ */
export function useChatUploads({ replying, setReplying, setPending, stickToBottom, dropPending, setMessages, setNotice }: {
  replying: ChatMessage | null; setReplying: (message: ChatMessage | null) => void;
  setPending: Dispatch<SetStateAction<Pending[]>>; stickToBottom: RefObject<boolean>; dropPending: (clientId: string) => void;
  setMessages: Dispatch<SetStateAction<ChatMessage[]>>; setNotice: (value: string) => void;
}) {
  const upload = async (kind: "image" | "audio", blob: Blob, meta: { w?: number; h?: number; duration?: number }, preview?: string) => {
    if (blob.size > FILE_MAX) { setNotice("Ֆայլը շատ մեծ է (առավելագույնը 10 ՄԲ)։"); return; }
    const clientId = crypto.randomUUID();
    const reply = replying ? toReply(replying) : null;
    setReplying(null);
    setPending((list) => [...list, { clientId, kind, body: "", at: Date.now(), preview, replyTo: reply }]);
    stickToBottom.current = true;
    const query = new URLSearchParams({ kind, clientId });
    if (reply) query.set("replyTo", String(reply.id));
    for (const [key, value] of Object.entries(meta)) if (value) query.set(key, String(value));
    const response = await fetch(`${CHAT_UPLOAD_PATH}?${query}`, { method: "POST", headers: { "Content-Type": blob.type || "application/octet-stream" }, body: blob }).catch(() => null);
    const result = await response?.json().catch(() => null) as { message?: ChatMessage; error?: string } | null;
    dropPending(clientId);
    if (result?.message) setMessages((list) => merge(list, [result.message!]));
    else setNotice(result?.error ?? (response?.status === 415 ? "Այս ձևաչափը չի ընդունվում։" : "Չհաջողվեց ուղարկել, փորձեք նորից։"));
  };

  const uploadBackground = async (file: File | undefined) => {
    if (!file) return;
    setNotice("Ֆոնը բեռնվում է…");
    const { blob } = await prepareImage(file);
    const response = await fetch(`${CHAT_UPLOAD_PATH}?kind=background`, { method: "POST", headers: { "Content-Type": blob.type || "image/jpeg" }, body: blob }).catch(() => null);
    setNotice(response?.ok ? "Ֆոնը փոխված է։ Այն տեսնում եք միայն դուք։" : "Ֆոնը չհաջողվեց բեռնել։");
  };

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    const { blob, w, h } = await prepareImage(file);
    await upload("image", blob, { w, h }, URL.createObjectURL(blob));
  };

  const { recording, startRecording, stopRecording } = useVoiceRecorder(upload, setNotice);

  return { uploadBackground, pickImage, recording, startRecording, stopRecording };
}

// Ինչ է անում այս ֆայլը. անձնական չատում նկարի, ձայնի և ֆոնի վերբեռնումը։ Կանչում է private-chat.tsx-ը։
