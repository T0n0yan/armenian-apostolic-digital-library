import { readPieces, type Piece } from "../church3d/pieces";

/** Տիրոջ պահած խաչքարերը, կամ `null`՝ երբ սկզբնական դասավորությունն է։ */
export async function getPieces(db: D1Database, church: string): Promise<Piece[] | null> {
  const row = await db.prepare("SELECT pieces_json FROM church_pieces WHERE model_id = ?").bind(church).first<{ pieces_json: string }>();
  return row ? readPieces(JSON.parse(row.pieces_json)) : null;
}

/** Պահում է դասավորությունը. `null`՝ վերադառնալ սկզբնականին։ */
export async function savePieces(db: D1Database, church: string, pieces: Piece[] | null, by: string) {
  if (!pieces) { await db.prepare("DELETE FROM church_pieces WHERE model_id = ?").bind(church).run(); return; }
  await db.prepare(
    "INSERT INTO church_pieces (model_id, pieces_json, updated_by) VALUES (?, ?, ?) "
    + "ON CONFLICT(model_id) DO UPDATE SET pieces_json = excluded.pieces_json, updated_by = excluded.updated_by, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')",
  ).bind(church, JSON.stringify(pieces), by).run();
}

// Ինչ է անում այս ֆայլը. կարդում և պահում է 3D մոդելների շուրջի խաչքարերը (church_pieces). կանչում է routes/church-pieces.ts-ը։
