export type Timings = Array<number | null>;

export function formatSeconds(value: number) {
  const minutes = Math.floor(value / 60);
  return `${minutes}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
}

export function currentAudio() {
  // Ներքևի գոտու (այլ էջից եկած) ձայնագրությունը այս սաղմոսինը չէ։
  return document.querySelector<HTMLAudioElement>("audio:not(.audio-dock-audio)");
}

// Ինչ է անում այս ֆայլը. սաղմոսի ձայնի օգնականներ. նշումների տիպը, վայրկյանների տեսքը (1:05) և էջի ձայնագրությունը։
// Կանչում են psalm-read-along.tsx-ը և նրա մասերը։
