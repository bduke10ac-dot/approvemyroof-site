-- sql-v2 PREFLIGHT read-only. CLEAR editor first.
SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('profiles','companies','products','projects','estimates','lead_captures','email_captures','lead_alert_outbox') ORDER BY 1;
SELECT id,name,public FROM storage.buckets ORDER BY 1;
SELECT schemaname,tablename,policyname,cmd,roles FROM pg_policies WHERE tablename IN ('lead_captures','email_captures','objects') ORDER BY 2,3;
SELECT tgrelid::regclass AS tbl,tgname FROM pg_trigger WHERE NOT tgisinternal AND tgrelid::regclass::text LIKE '%capture%';
