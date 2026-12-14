import { Api, type Entity } from "../telegram-client";
import { createTopicCategoryId, createTopicSlug, type BridgeCategory } from "../../../../shared/telegram-bridge-contract";
import type { TopicOptions } from "../adapter";
import type { GramContext } from "./chat";
import { topicMessageCount, topicStatus } from "./message";
import { cleanText } from "./text";

export async function listTopics(ctx: GramContext, { signal }: TopicOptions) {
  const output: BridgeCategory[] = [];
  for (const chatId of ctx.config.allowedChatIds) {
    signal.throwIfAborted();
    const entity: Entity = await ctx.client.getEntity(chatId);
    if (!(entity instanceof Api.Channel) || !entity.megagroup || !entity.forum) continue;
    let offsetDate = 0;
    let offsetId = 0;
    let offsetTopic = 0;
    const seen = new Set<number>();
    const found: Api.ForumTopic[] = [];
    for (let page = 0; page < 100; page += 1) {
      signal.throwIfAborted();
      const result = await ctx.client.invoke(new Api.messages.GetForumTopics({
        peer: entity,
        offsetDate,
        offsetId,
        offsetTopic,
        limit: 100,
      }));
      const topics = result.topics.filter((topic): topic is Api.ForumTopic => topic instanceof Api.ForumTopic);
      let added = 0;
      for (const topic of topics) {
        if (seen.has(topic.id)) continue;
        seen.add(topic.id);
        added += 1;
        found.push(topic);
      }
      if (topics.length < 100 || added === 0) break;
      const last = topics.at(-1)!;
      offsetDate = last.date;
      offsetId = last.topMessage;
      offsetTopic = last.id;
    }
    const messageCounts = await Promise.all(found.map(async (topic) => {
      signal.throwIfAborted();
      const messages = await ctx.client.getMessages(entity, { replyTo: topic.id, limit: 0 });
      return topicMessageCount(messages.total);
    }));
    output.push(...found.map((topic, index) => ({
      id: createTopicCategoryId(chatId, topic.id),
      slug: createTopicSlug(chatId, topic.id),
      name: cleanText(topic.title),
      defaultSort: "date-desc" as const,
      materialCount: null,
      messageCount: messageCounts[index],
      chatId,
      topicId: topic.id,
      status: topicStatus(topic),
      iconColor: topic.iconColor,
      iconEmojiId: topic.iconEmojiId?.toString() ?? null,
      isGeneral: topic.id === 1,
    })));
  }
  return output;
}

// Ինչ է անում այս ֆայլը. խմբի ֆորումի թեմաների ցուցակը՝ անունով, կարգավիճակով և հաղորդագրությունների քանակով։ Կանչում է adapter.ts-ը։
