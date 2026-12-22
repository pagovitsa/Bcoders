ALTER TABLE control ALTER COLUMN ai SET DEFAULT '{"allowed":false,"reasons":["AUTH_REQUIRED"],"reason":"Απαιτείται σύνδεση ChatGPT Pro"}';
-- Invalidate cached authorizations once. Preserve all unrelated state and audit history.
UPDATE control SET ai=(ai - ARRAY['reserve','remaining','windows','limitSource','tier','confirmedAt','expiresAt','autoReload','credits','checkedAt','auth','plan'])
  || '{"allowed":false,"reasons":["AUTH_REQUIRED"],"reason":"Απαιτείται σύνδεση ChatGPT Pro"}'::jsonb;
