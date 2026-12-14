-- «Կարգեր և վարքեր»-ի 6 բաժինը (տիրոջ որոշում, 2026-12-14). ուղեցույցները՝ նոր բաժիններով
-- («Նախորդը/Հաջորդը» մնում է նույն բաժնի ներսում)։ Բաժինների ցուցակը՝ app/data/church-sections.ts։
UPDATE guides SET section = 'sacraments', sort = 10 WHERE slug = 'sacraments';
UPDATE guides SET section = 'rites', sort = 10 WHERE slug = 'remembrance';
UPDATE guides SET section = 'rites', sort = 20 WHERE slug = 'rites';
UPDATE guides SET section = 'liturgy', sort = 10 WHERE slug = 'liturgy';
UPDATE guides SET section = 'liturgy', sort = 15 WHERE slug = 'patarag';
UPDATE guides SET section = 'liturgy', sort = 20 WHERE slug = 'hours';
UPDATE guides SET section = 'liturgy', sort = 30 WHERE slug = 'hymns';
UPDATE guides SET section = 'year', sort = 10 WHERE slug = 'calendar';
UPDATE guides SET section = 'year', sort = 20 WHERE slug = 'feasts';
UPDATE guides SET section = 'year', sort = 30 WHERE slug = 'fasting';
UPDATE guides SET section = 'conduct', sort = 10 WHERE slug = 'etiquette';
UPDATE guides SET section = 'conduct', sort = 20 WHERE slug = 'when';
UPDATE guides SET section = 'know', sort = 10 WHERE slug = 'creed';
UPDATE guides SET section = 'know', sort = 20 WHERE slug = 'structure';
UPDATE guides SET section = 'know', sort = 30 WHERE slug = 'symbols';
UPDATE guides SET section = 'know', sort = 40 WHERE slug = 'clergy';
UPDATE guides SET section = 'know', sort = 50 WHERE slug = 'books';
UPDATE guides SET section = 'know' WHERE section = 'church';
