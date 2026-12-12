-- Սրբավայրերի մարզերը՝ փակ ցուցակ։ «Գ. Առինջ»-ը (ազատ տեքստ, առանց մարզի) ցուցակում առանձին մարզ էր
-- դառնում, որովհետև խմբավորումը region-ի առաջին մասով է։ Հիմա առաջին մասը պետք է լինի regions.name-ից
-- մեկը (կամ region-ը դատարկ). կոդում նույն ցուցակը՝ app/utils/place-regions.ts։
CREATE TABLE regions (
  code TEXT PRIMARY KEY,          -- ISO 3166-2:AM (KT, ER…)
  name TEXT NOT NULL UNIQUE,      -- ինչպես պահվում է region-ում. «Կոտայքի մարզ»
  short_name TEXT NOT NULL UNIQUE, -- «Կոտայք»
  sort INTEGER NOT NULL
);
INSERT INTO regions (code, name, short_name, sort) VALUES
  ('ER', 'Երևան', 'Երևան', 0),
  ('AG', 'Արագածոտնի մարզ', 'Արագածոտն', 1),
  ('AR', 'Արարատի մարզ', 'Արարատ', 2),
  ('AV', 'Արմավիրի մարզ', 'Արմավիր', 3),
  ('GR', 'Գեղարքունիքի մարզ', 'Գեղարքունիք', 4),
  ('KT', 'Կոտայքի մարզ', 'Կոտայք', 5),
  ('LO', 'Լոռու մարզ', 'Լոռի', 6),
  ('SH', 'Շիրակի մարզ', 'Շիրակ', 7),
  ('SU', 'Սյունիքի մարզ', 'Սյունիք', 8),
  ('TV', 'Տավուշի մարզ', 'Տավուշ', 9),
  ('VD', 'Վայոց ձորի մարզ', 'Վայոց ձոր', 10);

-- 1. Սուրբ Հովհաննես եկեղեցի (Առինջ)՝ Կոտայքի մարզ։
UPDATE places SET region = 'Կոտայքի մարզ, Առինջ' WHERE id = 'surb-hovhannes-ekeghetsi-arinj';
UPDATE place_submissions SET region = 'Կոտայքի մարզ, Առինջ' WHERE region IN ('Գ. Առինջ', 'գ. Առինջ', 'Առինջ');

-- 2. Կարճ անունով մարզ («Կոտայք, Աբովյան» → «Կոտայքի մարզ, Աբովյան»)։
UPDATE places SET region = (SELECT name FROM regions WHERE region = short_name OR region LIKE short_name || ',%')
  || substr(region, length((SELECT short_name FROM regions WHERE region = short_name OR region LIKE short_name || ',%')) + 1)
WHERE EXISTS (SELECT 1 FROM regions WHERE short_name <> name AND (region = short_name OR region LIKE short_name || ',%'));
UPDATE place_submissions SET region = (SELECT name FROM regions WHERE region = short_name OR region LIKE short_name || ',%')
  || substr(region, length((SELECT short_name FROM regions WHERE region = short_name OR region LIKE short_name || ',%')) + 1)
WHERE EXISTS (SELECT 1 FROM regions WHERE short_name <> name AND (region = short_name OR region LIKE short_name || ',%'));

-- 3. «գ.» / «ք.» նախածանցը բնակավայրի անունից («Կոտայքի մարզ, գ. Առինջ» → «…, Առինջ»)։
UPDATE places SET region = replace(replace(replace(replace(region, ', Գ. ', ', '), ', գ. ', ', '), ', Ք. ', ', '), ', ք. ', ', ')
WHERE region LIKE '%, Գ. %' OR region LIKE '%, գ. %' OR region LIKE '%, Ք. %' OR region LIKE '%, ք. %';
UPDATE place_submissions SET region = replace(replace(replace(replace(region, ', Գ. ', ', '), ', գ. ', ', '), ', Ք. ', ', '), ', ք. ', ', ')
WHERE region LIKE '%, Գ. %' OR region LIKE '%, գ. %' OR region LIKE '%, Ք. %' OR region LIKE '%, ք. %';

-- 4. Այսուհետ DB-ն ինքը մերժում է ցուցակից դուրս մարզը։ UPDATE-ի դեպքում՝ միայն երբ region-ը փոխվում է,
-- որ հին (դեռ չուղղված) տողի մյուս դաշտերը խմբագրելը չարգելվի. կոդը (placeRegion) ամեն պահպանելիս ուղղում է։
CREATE TRIGGER places_region_insert BEFORE INSERT ON places
WHEN NEW.region <> '' AND NOT EXISTS (SELECT 1 FROM regions WHERE name = trim(CASE WHEN instr(NEW.region, ',') > 0 THEN substr(NEW.region, 1, instr(NEW.region, ',') - 1) ELSE NEW.region END))
BEGIN
  SELECT RAISE(ABORT, 'places.region: unknown region');
END;
CREATE TRIGGER places_region_update BEFORE UPDATE OF region ON places
WHEN NEW.region IS NOT OLD.region AND NEW.region <> '' AND NOT EXISTS (SELECT 1 FROM regions WHERE name = trim(CASE WHEN instr(NEW.region, ',') > 0 THEN substr(NEW.region, 1, instr(NEW.region, ',') - 1) ELSE NEW.region END))
BEGIN
  SELECT RAISE(ABORT, 'places.region: unknown region');
END;
CREATE TRIGGER place_submissions_region_insert BEFORE INSERT ON place_submissions
WHEN NEW.region <> '' AND NOT EXISTS (SELECT 1 FROM regions WHERE name = trim(CASE WHEN instr(NEW.region, ',') > 0 THEN substr(NEW.region, 1, instr(NEW.region, ',') - 1) ELSE NEW.region END))
BEGIN
  SELECT RAISE(ABORT, 'place_submissions.region: unknown region');
END;
CREATE TRIGGER place_submissions_region_update BEFORE UPDATE OF region ON place_submissions
WHEN NEW.region IS NOT OLD.region AND NEW.region <> '' AND NOT EXISTS (SELECT 1 FROM regions WHERE name = trim(CASE WHEN instr(NEW.region, ',') > 0 THEN substr(NEW.region, 1, instr(NEW.region, ',') - 1) ELSE NEW.region END))
BEGIN
  SELECT RAISE(ABORT, 'place_submissions.region: unknown region');
END;
