-- Իրական այցելուներ. ամեն սարք (անանուն պատահական համար) օրը մեկ տող, երբ էջում իրական գործողություն է եղել
-- (10 վրկ բաց կամ ոլորել/սեղմել)։ Ռոբոտները չեն գրվում։ Օրը՝ Երևանի ժամով (YYYY-MM-DD)։
CREATE TABLE visitor_days (
  visitor_id TEXT NOT NULL,
  day TEXT NOT NULL,
  PRIMARY KEY (visitor_id, day)
) WITHOUT ROWID;
CREATE INDEX idx_visitor_days_day ON visitor_days(day);

-- Ռոբոտների էջերը օրերով (Google, Bing, GPTBot…). ամեն տող՝ օր + ռոբոտ + էջերի թիվ։
CREATE TABLE bot_hits (
  day TEXT NOT NULL,
  bot TEXT NOT NULL,
  hits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, bot)
) WITHOUT ROWID;
