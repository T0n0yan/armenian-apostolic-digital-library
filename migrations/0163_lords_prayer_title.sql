-- «Հայր մեր» աղոթքի վերնագիրը՝ «Տերունական աղոթք» (տիրոջ որոշում, 2027-01-01)։ Տեքստը չի փոխվում։
-- Համաժամեցումը նույն անունն է պահում shared/own-titles.ts-ից։ Staging-ում այս նյութը չկա, այնտեղ ոչինչ չի փոխվում։
UPDATE library_search_documents SET original_text = 'Տերունական աղոթք', normalized_text = 'տերունական աղոթք', aliases_text = 'terunakan axotq'
  WHERE chat_id = '-1002993860753' AND message_id = 69 AND field_id = 'title-0';
UPDATE library_search_fts SET normalized_text = 'տերունական աղոթք', aliases_text = 'terunakan axotq'
  WHERE chat_id = '-1002993860753' AND message_id = 69 AND field_id = 'title-0';
UPDATE library_materials SET title = 'Տերունական աղոթք', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE chat_id = '-1002993860753' AND message_id = 69;
