import { useRef, useState } from "react";

import { recorderType } from "./chat-format";

type Upload = (kind: "image" | "audio", blob: Blob, meta: { w?: number; h?: number; duration?: number }, preview?: string) => Promise<void>;

/** Ձայնային նամակի ձայնագրումը (առավելագույնը 10 րոպե)։ Ավարտելիս ֆայլը տալիս է upload-ին։ */
export function useVoiceRecorder(upload: Upload, setNotice: (value: string) => void) {
  const [recording, setRecording] = useState<{ started: number } | null>(null);
  const recorderRef = useRef<{ recorder: MediaRecorder; chunks: Blob[]; cancelled: boolean; stream: MediaStream } | null>(null);

  const startRecording = async () => {
    const type = recorderType();
    if (type === null || !navigator.mediaDevices?.getUserMedia) { setNotice("Այս բրաուզերը ձայնագրել չի կարող։"); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const state = { recorder, chunks: [] as Blob[], cancelled: false, stream };
      recorderRef.current = state;
      const started = Date.now();
      recorder.ondataavailable = (event) => { if (event.data.size) state.chunks.push(event.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        recorderRef.current = null;
        setRecording(null);
        if (state.cancelled || !state.chunks.length) return;
        const blob = new Blob(state.chunks, { type: (recorder.mimeType || type || "audio/webm").split(";")[0] });
        void upload("audio", blob, { duration: (Date.now() - started) / 1000 });
      };
      recorder.start(1000);
      setRecording({ started });
      // 10 րոպեից ավտոմատ կանգ։
      window.setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, 10 * 60_000);
    } catch {
      setNotice("Խոսափողը թույլատրված չէ։ Թույլատրեք բրաուզերի կարգավորումներում։");
    }
  };
  const stopRecording = (cancel: boolean) => {
    const state = recorderRef.current;
    if (!state) return;
    state.cancelled = cancel;
    if (state.recorder.state !== "inactive") state.recorder.stop();
  };

  return { recording, startRecording, stopRecording };
}

// Ինչ է անում այս ֆայլը. անձնական չատի ձայնագրումը (խոսափող → ձայնային նամակ)։ Կանչում է private-chat.tsx-ը։
