-- 0102. Տիրոջ խմբագրումները կոդի տեքստերի վրա (իրավիճակներ, «Վարք եկեղեցում»). բանալի → «ճանապարհ → տեքստ» JSON
CREATE TABLE IF NOT EXISTS content_edits (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
