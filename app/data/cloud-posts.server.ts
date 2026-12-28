import type { BridgePost } from "../../shared/telegram-bridge-contract";
import { hydrateRows, materialSelect, type MaterialRow } from "./cloud-library.server";

/** D1-ը մեկ հարցման մեջ թույլ է տալիս 100 արժեք, ամեն նյութը 2 արժեք է։ */
const PER_STATEMENT = 40;

/**
 * Շատ նյութ միանգամից՝ «chat:message» բանալիով։ Բոլորը գալիս են մեկ-երկու batch-ով, որովհետև Cloudflare-ի անվճար
 * փաթեթը մեկ էջի համար թույլ է տալիս 50 հարցում (batch-ը մեկն է)։
 */
export async function getCloudLibraryPosts(database: D1Database, references: Array<{ chat_id: string; message_id: number }>) {
  const posts = new Map<string, BridgePost>();
  if (!references.length) return posts;
  const statements: D1PreparedStatement[] = [];
  for (let offset = 0; offset < references.length; offset += PER_STATEMENT) {
    const part = references.slice(offset, offset + PER_STATEMENT);
    const clauses = part.map(() => "(materials.chat_id = ? AND materials.message_id = ?)").join(" OR ");
    statements.push(database.prepare(
      `${materialSelect()}
       WHERE materials.sync_state = 'ready' AND materials.deleted_at IS NULL
         AND topics.is_general = 0 AND topics.status != 'hidden' AND (${clauses})`,
    ).bind(...part.flatMap((row) => [row.chat_id, row.message_id])));
  }
  const rows = (await database.batch<MaterialRow>(statements)).flatMap((result) => result.results);
  for (const post of await hydrateRows(database, rows)) posts.set(`${post.chatId}:${post.messageId}`, post);
  return posts;
}

// Ինչ է անում այս ֆայլը. բազայից միանգամից վերցնում է շատ նյութ (պահվածների ցանկը). կանչում է data/saved-materials/hydrate.server.ts-ը։
