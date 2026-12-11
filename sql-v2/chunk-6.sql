-- 050200 sql-v2 CHUNK 6/6 source lines 453-522 verbatim. CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- Guard: this chunk creates NO profiles/companies/products/projects/estimates tables.
DO $$ BEGIN RAISE NOTICE 'sql-v2 chunk 6 start'; END $$;
-- =====================================================================
-- 8) Post-apply assertions (fail the migration rather than half-apply).
-- =====================================================================
DO $$
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'deny anon/auth all'
  ) THEN
    RAISE EXCEPTION 'wave19: storage "deny anon/auth all" policy still present';
  END IF;

  IF (SELECT count(*) FROM pg_trigger
      WHERE tgrelid IN ('public.lead_captures'::regclass,
                        'public.email_captures'::regclass)
        AND tgname LIKE '%_force_server_fields' AND NOT tgisinternal) <> 2 THEN
    RAISE EXCEPTION 'wave19: lead/email force-server-fields triggers missing';
  END IF;

  IF to_regclass('public.consents') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'consents'
      AND cmd = 'INSERT'
  ) THEN
    RAISE EXCEPTION 'wave19: consents INSERT policy still present';
  END IF;
END $$;

-- =====================================================================
-- Verification queries — run manually after applying (read-only).
-- =====================================================================
-- 1. Storage policies: expect NO anon row and no "deny anon/auth all".
--    Own-folder policy is "own claim-documents rw" until 050300, then
--    SELECT-only "own claim-documents read" — this file must not
--    recreate rw after 050300 has run.
--   SELECT policyname, cmd, roles, qual, with_check FROM pg_policies
--    WHERE schemaname='storage' AND tablename='objects';
-- 2. Buckets: any public=true bucket is world-readable by URL regardless
--    of RLS — confirm each is intended public; claim-documents must be
--    public=false.
--   SELECT id, name, public FROM storage.buckets;
-- 3. Triggers present on all three tables:
--   SELECT tgrelid::regclass AS tbl, tgname FROM pg_trigger
--    WHERE tgname LIKE '%_force_server_fields' AND NOT tgisinternal;
-- 4. Capture policies: INSERT-only for anon/authenticated; consents has
--    SELECT only.
--   SELECT tablename, policyname, cmd, roles FROM pg_policies
--    WHERE schemaname='public'
--      AND tablename IN ('lead_captures','email_captures','consents')
--    ORDER BY tablename, cmd;
-- 5. Column grants: anon/authenticated hold INSERT on form columns only
--    (no id/status/created_at), nothing on consents.
--   SELECT table_name, grantee, privilege_type, column_name
--     FROM information_schema.column_privileges
--    WHERE table_schema='public'
--      AND table_name IN ('lead_captures','email_captures','consents')
--      AND grantee IN ('anon','authenticated')
--    ORDER BY table_name, grantee, column_name;
-- 6. NOT VALID constraints awaiting validation (validate each once its
--    table is clean; a failure names the offending legacy rows):
--   SELECT conrelid::regclass AS tbl, conname FROM pg_constraint
--    WHERE NOT convalidated AND connamespace='public'::regnamespace;
-- 7. Spoof smoke test (anon key, PostgREST or SQL as anon): insert a lead
--    with status='closed', created_at='2000-01-01', a chosen id, and
--    utm_source='someone@example.com' — expect rejection (column grant /
--    UTM check) or, without utm, a row stored as status='new',
--    created_at=now(), fresh id. Delete the test row afterwards.
-- 8. Flood smoke test: 6th lead in an hour with the same email/phone
--    must raise 'lead capture rate limit exceeded'.
