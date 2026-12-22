ALTER TABLE control ALTER COLUMN ai SET DEFAULT '{"allowed":false,"reasons":["AUTH_REQUIRED","QUOTA_UNKNOWN","CREDIT_HOLD"],"reason":"Απαιτείται σύνδεση και επιβεβαίωση υπολοίπου","reserve":0,"remaining":null}';
UPDATE control SET ai=jsonb_set(ai,'{reserve}','0') WHERE ai->'reserve'='10'::jsonb;
