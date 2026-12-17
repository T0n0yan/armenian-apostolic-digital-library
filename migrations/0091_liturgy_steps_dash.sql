-- «Սուրբ Պատարագ» ուղեցույցի «Ընթացքը». տողերի սկզբի «- »-ը հանվում է (քայլերը արդեն համարակալված են, «1 - …» էր երևում)։
UPDATE guides SET body_json = replace(replace(body_json, '"steps": "- ', '"steps": "'), '\n- ', '\n'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE slug = 'liturgy';
