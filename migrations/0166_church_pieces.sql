-- Եկեղեցու 3D մոդելի շուրջը տիրոջ դասավորած խաչքարերը (JSON ցանկ)։ Տող չկա՝ երևում է սկզբնական դասավորությունը։
CREATE TABLE IF NOT EXISTS church_pieces (
  model_id TEXT PRIMARY KEY,
  pieces_json TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
