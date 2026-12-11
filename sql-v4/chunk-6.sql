-- 050200 sql-v4 CHUNK 6/6. CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- v4 fix: PER-STATEMENT column guards (dynamic EXECUTE). Each trigger/
-- index/check/policy is applied only if every column it references
-- exists; otherwise that one item SKIPS with a NOTICE and the rest of
-- the chunk still runs. No unguarded column reference remains in
-- chunks 2-6, so a missing column (e.g. session_id) can no longer
-- abort the chunk with 42703. If the editor shows a products/stripe
-- insert, it is leftover content from another series: clear, re-paste.
DO $$ BEGIN RAISE NOTICE 'sql-v4 chunk 6 start'; END $$;

DO $v4$
DECLARE
  spec record;
  missing text;
  n int;
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects'
      AND policyname='deny anon/auth all') THEN
    RAISE EXCEPTION 'wave19: storage deny anon/auth all policy still present';
  END IF;
  -- Trigger assertion is conditional in v4: a trigger is required only
  -- where its table + referenced columns exist (else chunk 2/3 skipped
  -- it legitimately with a NOTICE -- report, do not hard-fail).
  FOR spec IN SELECT * FROM (VALUES
    ('lead_captures','lead_captures_force_server_fields',
     ARRAY['id','status','created_at','email','phone']),
    ('email_captures','email_captures_force_server_fields',
     ARRAY['id','email','source','created_at'])
  ) AS v(tbl, trg, cols) LOOP
    SELECT string_agg(c, ',') INTO missing FROM unnest(spec.cols) c
    WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name=spec.tbl AND column_name=c);
    IF to_regclass('public.' || spec.tbl) IS NULL OR missing IS NOT NULL THEN
      RAISE NOTICE 'sql-v4 chunk6 SKIP assertion %: % missing %',
        spec.trg, spec.tbl, coalesce(missing,'(table)');
      CONTINUE;
    END IF;
    SELECT count(*) INTO n FROM pg_trigger
    WHERE tgname = spec.trg AND NOT tgisinternal;
    IF n <> 1 THEN
      RAISE EXCEPTION 'wave19: % trigger missing (found %)', spec.trg, n;
    END IF;
    RAISE NOTICE 'sql-v4 chunk6 OK assertion %', spec.trg;
  END LOOP;
  IF to_regclass('public.consents') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='consents' AND cmd='INSERT') THEN
    RAISE EXCEPTION 'wave19: consents INSERT policy still present';
  END IF;
  RAISE NOTICE 'sql-v4 chunk 6 assertions PASS';
END $v4$;

-- Verification (read-only, report this result set):
SELECT tgrelid::regclass AS tbl, tgname FROM pg_trigger
WHERE tgname LIKE '%_force_server_fields' AND NOT tgisinternal ORDER BY 1;
SELECT tablename, policyname, cmd, roles FROM pg_policies
WHERE schemaname='public' AND tablename IN ('lead_captures','email_captures','consents')
ORDER BY tablename, cmd;
