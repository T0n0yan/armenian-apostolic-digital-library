-- «Աստծու» → «Աստծո» (տիրոջ որոշում, 2026-12-19)։ Փոխվում է միայն առանձին բառը, ոչ «Աստծուն», «Աստծուց»։
UPDATE guides SET
  body_json = replace(replace(replace(body_json, 'Աստծու ', 'Աստծո '), 'Աստծու"', 'Աստծո"'), 'Աստծու։', 'Աստծո։'),
  summary = replace(replace(replace(summary, 'Աստծու ', 'Աստծո '), 'Աստծու"', 'Աստծո"'), 'Աստծու։', 'Աստծո։'),
  description = replace(replace(replace(description, 'Աստծու ', 'Աստծո '), 'Աստծու"', 'Աստծո"'), 'Աստծու։', 'Աստծո։')
WHERE body_json LIKE '%Աստծու%' OR summary LIKE '%Աստծու%' OR description LIKE '%Աստծու%';
