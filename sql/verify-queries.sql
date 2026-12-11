-- ApproveMyRoof wave19 20261211050200 — VERIFY (read-only, run after chunk-6)
-- Source: verification block lines 482-522 of the migration, uncommented,
-- plus trigger SECURITY DEFINER check. Paste whole file or one query at a time.

-- 1. Storage policies: expect NO anon row and no "deny anon/auth all".
--    Own-folder policy is "own claim-documents rw" until 050300, then
--    SELECT-only "own claim-documents read" — 050200 must not recreate rw.
SELECT policyname, cmd, roles, qual, with_check FROM pg_policies
 WHERE schemaname='storage' AND tablename='objects';

-- 2. Buckets: any public=true bucket is world-readable by URL regardless
--    of RLS — confirm each is intended public; claim-documents must be
--    public=false.
SELECT id, name, public FROM storage.buckets;

-- 3. Triggers present on all three tables (lead/email required; consents
--    if the table exists):
SELECT tgrelid::regclass AS tbl, tgname FROM pg_trigger
 WHERE tgname LIKE '%_force_server_fields' AND NOT tgisinternal;

-- 3b. All three force functions SECURITY DEFINER (prosecdef = true),
--     else anon inserts fail on the flood-cap count:
SELECT proname, prosecdef FROM pg_proc
 WHERE proname LIKE 'force_%_server_fields'
   AND pronamespace = 'public'::regnamespace;

-- 4. Capture policies: INSERT-only for anon/authenticated; consents has
--    SELECT only (no INSERT policy at all).
SELECT tablename, policyname, cmd, roles FROM pg_policies
 WHERE schemaname='public'
   AND tablename IN ('lead_captures','email_captures','consents')
 ORDER BY tablename, cmd;

-- 5. Column grants: anon/authenticated hold INSERT on form columns only
--    (no id/status/created_at); consents: authenticated SELECT only, anon none.
SELECT table_name, grantee, privilege_type, column_name
  FROM information_schema.column_privileges
 WHERE table_schema='public'
   AND table_name IN ('lead_captures','email_captures','consents')
   AND grantee IN ('anon','authenticated')
 ORDER BY table_name, grantee, column_name;

-- 6. NOT VALID constraints awaiting validation (expected non-empty right
--    after apply; validate each later once its table is clean):
SELECT conrelid::regclass AS tbl, conname FROM pg_constraint
 WHERE NOT convalidated AND connamespace='public'::regnamespace;

-- 7. Outbox (050100) present + pending count (service-role/dashboard only):
SELECT count(*) AS outbox_pending FROM public.lead_alert_outbox WHERE sent_at IS NULL;

-- 8. Row baselines before/after smoke test (delete smoke rows, re-check):
SELECT (SELECT count(*) FROM public.lead_captures)  AS leads,
       (SELECT count(*) FROM public.email_captures) AS emails,
       (SELECT count(*) FROM public.lead_alert_outbox) AS outbox;
