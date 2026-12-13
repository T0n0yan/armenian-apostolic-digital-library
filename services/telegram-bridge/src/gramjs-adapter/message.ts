import { Api } from "../telegram-client";
import type { BridgeCategory, BridgeLocation, BridgePoll } from "../../../../shared/telegram-bridge-contract";
import type { TelegramPost } from "../adapter";
import { cleanText, isoDate, mapFormattedText } from "./text";

export function topicId(message: Api.Message) {
  if (!message.replyTo?.forumTopic) return null;
  return message.replyTo.replyToTopId ?? message.replyTo.replyToMsgId ?? null;
}

export function groupedId(message: Api.Message) {
  return message.groupedId?.toString() ?? null;
}

/** Sender of a post: the user, or the chat itself for anonymous admins and channel posts. */
export function messageAuthor(chatId: string, message: Api.Message): { authorId: string; authorName: string | null } {
  const from = message.fromId;
  const authorId = from instanceof Api.PeerUser ? from.userId.toString()
    : from instanceof Api.PeerChannel ? `-100${from.channelId.toString()}`
      : chatId;
  const sender = (message as unknown as { sender?: unknown }).sender;
  const senderName = sender instanceof Api.User
    ? [sender.firstName, sender.lastName].filter(Boolean).join(" ").trim()
    : sender instanceof Api.Channel || sender instanceof Api.Chat ? sender.title : "";
  const visible = (value: string | null | undefined) => value?.replace(/[\u00AD\u200B-\u200F\u2060\uFEFF]/gu, "").trim() || null;
  const username = sender instanceof Api.User && sender.username ? `@${sender.username}` : null;
  return { authorId, authorName: visible(message.postAuthor) ?? visible(senderName) ?? username };
}

export function isMessage(value: Api.Message | undefined): value is Api.Message {
  return value instanceof Api.Message;
}

type PollShape = {
  question: { text: string; entities?: Api.TypeMessageEntity[] };
  answers: Array<{ text: { text: string; entities?: Api.TypeMessageEntity[] }; option: Buffer }>;
  closed?: boolean;
  publicVoters?: boolean;
  multipleChoice?: boolean;
  quiz?: boolean;
};
type PollResultsShape = {
  results?: Array<{ option: Buffer; voters?: number; chosen?: boolean; correct?: boolean }>;
  totalVoters?: number;
  solution?: string;
  solutionEntities?: Api.TypeMessageEntity[];
};

function pollDto(poll: PollShape, results: PollResultsShape): BridgePoll {
  const resultByOption = new Map((results.results ?? []).map((result) => [Buffer.from(result.option).toString("base64url"), result]));
  return {
    question: mapFormattedText(poll.question.text, poll.question.entities),
    options: poll.answers.map((answer) => {
      const result = resultByOption.get(Buffer.from(answer.option).toString("base64url"));
      return {
        text: mapFormattedText(answer.text.text, answer.text.entities),
        voterCount: result?.voters ?? 0,
        ...(result?.correct ? { correct: true } : {}),
      };
    }),
    totalVoters: results.totalVoters ?? 0,
    closed: Boolean(poll.closed),
    anonymous: !poll.publicVoters,
    multipleChoice: Boolean(poll.multipleChoice),
    quiz: Boolean(poll.quiz),
    ...(results.solution ? { solution: results.solution } : {}),
  };
}

export function pollFor(message: Api.Message): BridgePoll | null {
  if (!(message.media instanceof Api.MessageMediaPoll)) return null;
  const answers = message.media.poll.answers.filter((answer): answer is Api.PollAnswer => answer instanceof Api.PollAnswer);
  return pollDto({ ...message.media.poll, answers }, message.media.results);
}

export function locationFor(message: Api.Message): BridgeLocation | null {
  const media = message.media;
  const venue = media instanceof Api.MessageMediaVenue ? media : null;
  const live = media instanceof Api.MessageMediaGeoLive ? media : null;
  const point = venue?.geo ?? (media instanceof Api.MessageMediaGeo ? media.geo : live?.geo);
  if (!(point instanceof Api.GeoPoint)) return null;
  return {
    latitude: point.lat,
    longitude: point.long,
    title: venue?.title ?? null,
    address: venue?.address ?? null,
    provider: venue?.provider ?? null,
    venueId: venue?.venueId ?? null,
    venueType: venue?.venueType ?? null,
    live: Boolean(live),
    livePeriodSeconds: live?.period ?? null,
    heading: live?.heading ?? null,
    proximityNotificationRadius: live?.proximityNotificationRadius ?? null,
    expiresAt: live && message.date ? isoDate(message.date + live.period) : null,
  };
}

export function contentTypeFor(post: Pick<TelegramPost, "media" | "poll" | "location" | "contentText" | "unsupportedType">) {
  if (post.poll) return "poll" as const;
  if (post.location) return "location" as const;
  if (post.media.length > 1) return "album" as const;
  if (post.media[0]) return post.media[0].kind;
  if (post.unsupportedType) return "unsupported" as const;
  return "text" as const;
}

export function topicStatus(topic: Api.ForumTopic): BridgeCategory["status"] {
  return topic.hidden ? "hidden" : topic.closed ? "closed" : "open";
}

export function topicMessageCount(total: number | undefined) {
  return typeof total === "number" ? Math.max(0, total - 1) : null;
}

// Ինչ է անում այս ֆայլը. հաղորդագրությունից հանում է թեման, ալբոմի խումբը, հեղինակը, հարցումը, տեղանքը և նյութի տեսակը։ Կանչում են chat.ts-ը, posts.ts-ը և topics.ts-ը։
