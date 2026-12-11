-- sql-v4 PREFLIGHT read-only. CLEAR editor first, paste ONLY this, RUN.
-- Report ALL result sets. Last set = actual products columns (the
-- 'amount' error came from a non-050200 insert; 050200 never touches products).
SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1;
SELECT table_name, string_agg(column_name, ',' ORDER BY ordinal_position) AS columns
FROM information_schema.columns
WHERE table_schema='public'
  AND table_name IN ('lead_captures','email_captures','consents','customer_leads','review_requests','products','stripe_events','purchases')
GROUP BY table_name ORDER BY 1;
SELECT schemaname,tablename,policyname,cmd,roles FROM pg_policies
WHERE tablename IN ('lead_captures','email_captures','consents','objects') ORDER BY 2,3;
SELECT tgrelid::regclass AS tbl,tgname FROM pg_trigger
WHERE NOT tgisinternal AND tgname LIKE '%force_server_fields' ORDER BY 1;
SELECT column_name,data_type FROM information_schema.columns
WHERE table_schema='public' AND table_name='products' ORDER BY ordinal_position;
-- v4: session_id / stripe_session_id presence (the chunk-2 index error):
SELECT table_name, column_name, data_type FROM information_schema.columns
WHERE table_schema='public' AND column_name IN ('session_id','stripe_session_id')
ORDER BY 1,2;
