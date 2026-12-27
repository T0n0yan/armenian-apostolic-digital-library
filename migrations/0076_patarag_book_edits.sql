-- Պատարագամատույցի խմբագրիչ (/patarag, միայն staging, PATARAG_EDITOR=1)։
-- Ամեն պահպանում՝ գրքի ամբողջ JSON-ի նոր տարբերակ (պատմություն, հետ վերադարձ)։ Վերջինը՝ ամենամեծ id-ով։
CREATE TABLE IF NOT EXISTS patarag_book_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  body TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
