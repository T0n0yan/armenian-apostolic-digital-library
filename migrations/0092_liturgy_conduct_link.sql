-- «Սուրբ Պատարագ» ուղեցույցի հղումը «Վարք եկեղեցում»-ի Պատարագի մասին՝ նոր անունով (տիրոջ խնդրանք, 2026-12-15)։
UPDATE guides SET body_json = replace(body_json, 'Ինչպես վարվել Պատարագին.', 'Վարքը Պատարագի ընթացքում.'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE slug = 'liturgy';
