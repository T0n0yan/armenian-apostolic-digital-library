-- Հղումների պահակ. կայքի վերնագիրը և թույլ է տալիս արդյոք իրեն ցույց տալ մեր էջի ներսում (/admin/links-ի «Նայել»)։
ALTER TABLE link_domains ADD COLUMN page_title TEXT NOT NULL DEFAULT '';
-- 1՝ թույլ է տալիս, 0՝ արգելում է (X-Frame-Options / frame-ancestors), NULL՝ դեռ հայտնի չէ։
ALTER TABLE link_domains ADD COLUMN frame_ok INTEGER;
