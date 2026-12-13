/** Կեղծ Telegram-ի փորձնական գրառումները (թեստերի և տեղական փորձի համար)։ */

import { createMaterialId } from "../../../../shared/telegram-bridge-contract";
import type { MediaDescriptor, TelegramPost } from "../adapter";

export const CHAT_ID = "-100900";
export const VIDEO_SIZE = 120 * 1024 * 1024 + 17;

function media(
  index: number,
  kind: MediaDescriptor["kind"],
  overrides: Partial<MediaDescriptor> = {},
): Omit<MediaDescriptor, "chatId" | "messageId"> {
  return {
    index,
    kind,
    mimeType: kind === "photo" ? "image/jpeg" : kind === "video" ? "video/mp4" : kind === "voice" ? "audio/ogg" : kind === "audio" ? "audio/mpeg" : "application/octet-stream",
    fileName: kind === "photo" ? `fixture-${index + 1}.jpg` : kind === "video" ? "fixture-video.mp4" : kind === "audio" ? "fixture-audio.mp3" : null,
    sizeBytes: kind === "video" ? VIDEO_SIZE : 8_192,
    width: kind === "photo" || kind === "video" ? 1280 : null,
    height: kind === "photo" || kind === "video" ? 720 : null,
    duration: kind === "video" ? 7_200 : kind === "voice" || kind === "audio" ? 49 : null,
    title: null,
    performer: null,
    waveform: kind === "voice" ? "AQIDBA" : null,
    hasThumbnail: kind === "photo" || kind === "video" || kind === "audio",
    altText: kind === "photo" ? "Փորձնական Telegram նկար" : "Փորձնական Telegram տեսանյութ",
    ...overrides,
  };
}

function post(input: Partial<TelegramPost> & Pick<TelegramPost, "messageId" | "title" | "contentText">): TelegramPost {
  return {
    id: createMaterialId(CHAT_ID, input.messageId),
    chatId: CHAT_ID,
    constituentMessageIds: [input.messageId],
    topicId: 700,
    forumTopicId: 700,
    mediaGroupId: null,
    telegramUrl: `https://t.me/fixture_channel/${input.messageId}`,
    captionText: "",
    formattedText: { text: input.contentText, entities: [] },
    formattedCaption: { text: "", entities: [] },
    richContent: null,
    contentType: "text",
    poll: null,
    location: null,
    unsupportedType: null,
    tags: [],
    publishedAt: new Date(Date.UTC(2026, 9, 15, 8, input.messageId % 60)).toISOString(),
    editedAt: null,
    dateValue: "2026-10-15",
    numberValue: null,
    media: [],
    deleted: false,
    ...input,
  };
}

export const MOCK_TELEGRAM_POSTS: TelegramPost[] = [
  post({ messageId: 113, title: "Փորձնական փաստաթուղթ", contentText: "Փաստաթղթի նկարագրություն", contentType: "document", media: [media(0, "document", { fileName: "fixture-document.pdf", mimeType: "application/pdf" })] }),
  post({
    messageId: 112,
    title: "Ձևաչափված ընթերցում",
    contentText: "Ձևաչափված ընթերցում Թավ տեքստ մեջբերում",
    contentType: "photo",
    media: [media(0, "photo")],
    richContent: {
      partial: false,
      blocks: [
        { type: "heading", level: 1, content: [{ type: "text", text: "Ձևաչափված ընթերցում" }] },
        { type: "paragraph", content: [{ type: "bold", children: [{ type: "text", text: "Թավ տեքստ" }] }, { type: "line-break" }, { type: "link", url: null, children: [{ type: "text", text: "անվտանգ fallback" }] }] },
        { type: "media", mediaIndex: 0, caption: [{ type: "italic", children: [{ type: "text", text: "Նկարի բացատրություն" }] }] },
        { type: "blockquote", expandable: false, blocks: [{ type: "paragraph", content: [{ type: "text", text: "մեջբերում" }] }], caption: [] },
      ],
    },
  }),
  post({ messageId: 110, title: "Չաջակցվող նյութ", contentText: "", contentType: "unsupported", unsupportedType: "unknown-attachment" }),
  post({
    messageId: 109,
    title: "Ո՞ր կլոր տարբերակն ես ընտրում",
    contentText: "",
    contentType: "poll",
    poll: {
      question: { text: "Ո՞ր կլոր տարբերակն ես ընտրում", entities: [] },
      options: [
        { text: { text: "Սաղմոս 12", entities: [] }, voterCount: 3 },
        { text: { text: "Սաղմոս 50", entities: [] }, voterCount: 5 },
      ],
      totalVoters: 8,
      closed: false,
      anonymous: true,
      multipleChoice: false,
      quiz: false,
    },
  }),
  post({
    messageId: 108,
    title: "Bacat Caffe",
    contentText: "",
    contentType: "location",
    location: {
      latitude: 40.1619,
      longitude: 44.2911,
      title: "Bacat Caffe",
      address: "Երևան",
      provider: "fixture",
      venueId: "fixture-venue",
      venueType: "church",
      live: false,
      livePeriodSeconds: null,
      heading: null,
      proximityNotificationRadius: null,
      expiresAt: null,
    },
  }),
  post({ messageId: 107, title: "Սաղմոս 12", contentText: "", contentType: "audio", media: [media(0, "audio", { title: "Սաղմոս 12", performer: "Փորձնական կատարող" })] }),
  post({ messageId: 106, title: "Մեծ տեսանյութ", contentText: "120 MB-ից մեծ հոգևոր տեսանյութ։", contentType: "video", tags: ["աղոթք"], media: [media(0, "video")] }),
  post({ messageId: 105, title: "Ջնջված հրապարակում", contentText: "", deleted: true }),
  post({ messageId: 104, title: "Խմբագրված խաղաղության խոսք", contentText: "Խմբագրված հայկական տեքստ և խաղաղության պատգամ։", editedAt: "2026-10-15T10:30:00.000Z" }),
  post({ messageId: 103, constituentMessageIds: [103, 111], title: "Պատկերաշար", contentText: "Երկու նկարով Telegram album։", contentType: "album", mediaGroupId: "fixture-album", media: [media(0, "photo"), media(1, "photo")] }),
  post({ messageId: 102, title: "Սուրբ պատկերի պատմություն", contentText: "Նկարագրություն՝ հրապարակման ամբողջ տեքստը։", captionText: "Նկարագրություն՝ հրապարակման ամբողջ տեքստը։", formattedCaption: { text: "Նկարագրություն՝ հրապարակման ամբողջ տեքստը։", entities: [] }, contentType: "photo", media: [media(0, "photo")] }),
  post({ messageId: 67, title: "Telegram նյութ #67", contentText: "Փորձնական ID որոնման նյութ։" }),
  post({ messageId: 101, title: "Առավոտյան աղոթք", contentText: "Տե՛ր, խաղաղություն պարգևիր մեր ժողովրդին։", formattedText: { text: "Տե՛ր, խաղաղություն պարգևիր մեր ժողովրդին։", entities: [{ type: "bold", offset: 0, length: 4, url: null }] }, tags: ["աղոթք"] }),
  ...Array.from({ length: 5 }, (_, index) => post({
    messageId: 100 - index,
    title: `Լրացուցիչ նյութ ${index + 1}`,
    contentText: `Cursor pagination fixture ${index + 1}`,
  })),
];

// Ինչ է անում այս ֆայլը. պատրաստում է փորձնական գրառումների ցանկը (տեքստ, նկար, հարցում, վայր, ձայն, մեծ տեսանյութ, ջնջված…)։
// Կանչում են `adapter.ts`-ը և `mock-adapter.ts` մուտքի միջոցով թեստերը։
