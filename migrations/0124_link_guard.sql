-- Արտաքին հղումների պահակ (app/data/link-guard.server.ts)։
-- Ամեն կիրակի ստուգվում է ամեն արտաքին կայք (մեկ անգամ՝ ոչ թե ամեն հղում)։

-- Մեկ տող՝ մեկ կայք (առանց «www.»-ի)։
CREATE TABLE link_domains (
  domain TEXT PRIMARY KEY,
  -- Ադմինը հաստատել է, որ կայքը վստահելի է։
  approved INTEGER NOT NULL DEFAULT 0,
  -- Հաստատման պահին այն կայքը, ուր վերահղում էր ('' = վերահղում չկար)։
  approved_target TEXT NOT NULL DEFAULT '',
  approved_at TEXT,
  -- Վերջին ստուգման արդյունքը։
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'ok', 'redirect', 'unreachable', 'parked', 'error')),
  target TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  link_count INTEGER NOT NULL DEFAULT 0,
  checked_at TEXT,
  -- Ինչի մասին արդեն գրվել է տիրոջը (կրկին չգրելու համար)։
  notified_key TEXT NOT NULL DEFAULT '',
  first_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Որտեղ է հանդիպում ամեն հղումը (ամեն ստուգման սկզբում նորից է լցվում)։
CREATE TABLE link_occurrences (
  url TEXT NOT NULL,
  domain TEXT NOT NULL,
  -- 'material:<chat_id>:<message_id>' կամ 'place:<id>'
  source TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  path TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (url, source)
);

CREATE INDEX idx_link_occurrences_domain ON link_occurrences(domain);
