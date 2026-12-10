-- Այցելուի մոտավոր տեղը (Cloudflare-ը որոշում է IP-ով). երկիր, մարզ, քաղաք և քաղաքի կենտրոնի կետը։
-- IP-ն չի պահվում, վիճակագրությունը մնում է անանուն։
ALTER TABLE site_presence ADD COLUMN country TEXT;
ALTER TABLE site_presence ADD COLUMN region_code TEXT;
ALTER TABLE site_presence ADD COLUMN region TEXT;
ALTER TABLE site_presence ADD COLUMN city TEXT;
ALTER TABLE site_presence ADD COLUMN latitude REAL;
ALTER TABLE site_presence ADD COLUMN longitude REAL;
CREATE INDEX idx_site_presence_country ON site_presence(country);
