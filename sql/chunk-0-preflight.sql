-- PREFLIGHT (read-only) run FIRST, paste results back if chunk-1 errors.
SELECT table_name, string_agg(column_name, ',' ORDER BY ordinal_position) AS cols
  FROM information_schema.columns
 WHERE table_schema='public'
   AND table_name IN ('lead_captures','email_captures','lead_alert_outbox','consents')
 GROUP BY table_name;
SELECT schemaname, tablename, policyname, cmd, roles FROM pg_policies
 WHERE tablename IN ('lead_captures','email_captures','objects');
SELECT tgrelid::regclass AS tbl, tgname, tgfoid::regproc AS fn FROM pg_trigger
 WHERE NOT tgisinternal
   AND tgrelid::regclass::text LIKE '%capture%';
SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role','postgres');
SELECT current_user, session_user, current_database();
