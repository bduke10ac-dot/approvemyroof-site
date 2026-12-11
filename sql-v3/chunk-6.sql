-- 050200 sql-v3 CHUNK 6/6. CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- v3 fix: every section is column-guarded (dynamic EXECUTE). A missing
-- table/column SKIPS that section with a NOTICE instead of aborting the
-- chunk (42703). There is NO products insert in 050200 -- if the editor
-- shows one, it is leftover content from another series: clear and re-paste.
DO $$ BEGIN RAISE NOTICE 'sql-v3 chunk 6 start'; END $$;

DO $v3$
DECLARE n int;
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects'
      AND policyname='deny anon/auth all') THEN
    RAISE EXCEPTION 'wave19: storage deny anon/auth all policy still present';
  END IF;
  SELECT count(*) INTO n FROM pg_trigger
  WHERE tgname IN ('lead_captures_force_server_fields','email_captures_force_server_fields')
    AND NOT tgisinternal;
  IF n <> 2 THEN
    RAISE EXCEPTION 'wave19: lead/email force-server-fields triggers missing (found %)', n;
  END IF;
  IF to_regclass('public.consents') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='consents' AND cmd='INSERT') THEN
    RAISE EXCEPTION 'wave19: consents INSERT policy still present';
  END IF;
  RAISE NOTICE 'sql-v3 chunk 6 assertions PASS';
END $v3$;

-- Verification (read-only, report this result set):
SELECT tgrelid::regclass AS tbl, tgname FROM pg_trigger
WHERE tgname LIKE '%_force_server_fields' AND NOT tgisinternal ORDER BY 1;
SELECT tablename, policyname, cmd, roles FROM pg_policies
WHERE schemaname='public' AND tablename IN ('lead_captures','email_captures','consents')
ORDER BY tablename, cmd;
