// Եկեղեցու ձայնագրությունները (`church_audio`, R2 church/…)՝ շարականներ, ուղեցույցներ, հարցեր։

export type ChurchAudio = { id: string; url: string; size: number };

/** Ձայնագրության հասցեն (R2 church/…). ?v=՝ չափը. սեղմելուց հետո (optimize-videos.ts) հղումը փոխվում է, ու քեշը հինը չի տալիս։ */
export const churchAudioUrl = (objectKey: string, size?: number) => `/church-media/${objectKey.replace(/^church\//u, "")}${size ? `?v=${size}` : ""}`;

// Ինչ է անում այս ֆայլը. եկեղեցու ձայնագրության տիպը և հասցեն (/church-media/…)։ Կանչում են
// app/data/liturgy-text.server.ts-ը և շարականների/ուղեցույցների էջերը։
