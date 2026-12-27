-- Տոնացույց. նոր տեսակ «barekendan» (Պահքի նախօրե)։ Բարեկենդանը տոն չէ։
-- SQLite-ը CHECK-ը չի փոխում, ուստի աղյուսակը վերակառուցվում է՝ տվյալները պահելով։
CREATE TABLE calendar_days_new (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'feast' CHECK (kind IN ('taghavar', 'feast', 'memorial', 'fast', 'barekendan')),
  hide INTEGER NOT NULL DEFAULT 0,
  updated_by TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
INSERT INTO calendar_days_new (id, day, title, kind, hide, updated_by, updated_at)
  SELECT id, day, title, CASE WHEN kind = 'feast' AND title LIKE '%Բարեկենդան%' THEN 'barekendan' ELSE kind END, hide, updated_by, updated_at FROM calendar_days;
DROP TABLE calendar_days;
ALTER TABLE calendar_days_new RENAME TO calendar_days;
CREATE INDEX IF NOT EXISTS calendar_days_day ON calendar_days (day);
