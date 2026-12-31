-- 0155. Եկեղեցիների արհեստանոցը կայքում (/admin/workshop)։ Ամեն տողը մեկ հավաքվող եկեղեցի է։
CREATE TABLE workshop_churches (
  id TEXT PRIMARY KEY,
  -- R2-ի գաղտնի թղթապանակը (workshop/<folder>/…). բրաուզերին երբեք չի ուղարկվում
  folder TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  -- Ամեն պահելուց աճում է, որ երկու սարք իրար աշխատանք չջնջեն
  rev INTEGER NOT NULL DEFAULT 1,
  parts_count INTEGER NOT NULL DEFAULT 0,
  -- {"parts": […], "scans": {…}}
  data_json TEXT NOT NULL,
  has_cover INTEGER NOT NULL DEFAULT 0,
  changed_at INTEGER NOT NULL,
  -- Ջնջվածը 30 օր կարելի է վերադարձնել
  deleted_at INTEGER
);

-- Ինչ է անում այս ֆայլը. ավելացնում է արհեստանոցի աղյուսակը։ Կիրառվում է D1-ում deploy-ի ժամանակ, օգտագործում է app/data/workshop.server.ts-ը։
