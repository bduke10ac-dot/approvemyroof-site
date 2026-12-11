-- 050200 sql-v5 CHUNK 6/6 (fix). CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- Context: sql-v4 chunks 2-5 SUCCEEDED; v4 chunk 6 assertion failed:
--   'wave19: storage deny anon/auth all policy still present'
-- So the chunk-1 DROP POLICY never landed live (chunk 1 was the wrong
-- series / leftover-editor run earlier). This v5 chunk 6 does the drop
-- itself, then re-runs every v4 chunk-6 assertion.
-- Drop is DYNAMIC exact-name lookup: the policyname is read back from
-- pg_policies and quoted with %I, so stored case/spacing cannot make
-- the DROP silently miss (DROP POLICY IF EXISTS with a mismatched
-- literal name is a silent no-op -- that is the failure mode here).
-- Scope: drops ONLY the storage.objects policy whose normalized name
-- is 'deny anon/auth all' (the permissive-OR anon/authenticated CRUD
-- grant on every bucket except claim-documents). No other storage
-- policy is touched ('own claim-documents rw/read' left as-is).
-- Idempotent: safe to re-run; second run finds nothing and passes.
DO $$ BEGIN RAISE NOTICE 'sql-v5 chunk 6 start'; END $$;

-- =====================================================================
-- 1) Drop the storage permissive-OR policy by exact stored name.
-- =====================================================================
DO $v5$
DECLARE
  r record;
  dropped int := 0;
BEGIN
  IF to_regclass('storage.objects') IS NULL THEN
    RAISE NOTICE 'sql-v5 chunk6 SKIP storage drop: storage.objects missing (not a Supabase DB?)';
    RETURN;
  END IF;

  FOR r IN
    SELECT policyname, cmd, roles, qual, with_check
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND lower(btrim(policyname)) = 'deny anon/auth all'
  LOOP
    RAISE NOTICE 'sql-v5 chunk6 dropping storage policy % (cmd=%, roles=%, qual=%)',
      r.policyname, r.cmd, r.roles, r.qual;
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', r.policyname);
    dropped := dropped + 1;
  END LOOP;

  IF dropped = 0 THEN
    RAISE NOTICE 'sql-v5 chunk6 storage policy already absent -- nothing to drop';
  ELSE
    RAISE NOTICE 'sql-v5 chunk6 dropped % storage policy(ies)', dropped;
  END IF;
END $v5$;

-- =====================================================================
-- 2) Re-assert (v4 chunk-6 assertions, storage check now post-drop).
-- =====================================================================
DO $v5$
DECLARE
  spec record;
  missing text;
  n int;
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects'
      AND lower(btrim(policyname))='deny anon/auth all') THEN
    RAISE EXCEPTION 'wave19: storage deny anon/auth all policy still present after v5 drop';
  END IF;
  RAISE NOTICE 'sql-v5 chunk6 OK assertion storage deny anon/auth all absent';
  -- Trigger assertion conditional (as v4): required only where table +
  -- referenced columns exist (else chunk 2/3 skipped it with a NOTICE).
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
      RAISE NOTICE 'sql-v5 chunk6 SKIP assertion %: % missing %',
        spec.trg, spec.tbl, coalesce(missing,'(table)');
      CONTINUE;
    END IF;
    SELECT count(*) INTO n FROM pg_trigger
    WHERE tgname = spec.trg AND NOT tgisinternal;
    IF n <> 1 THEN
      RAISE EXCEPTION 'wave19: % trigger missing (found %)', spec.trg, n;
    END IF;
    RAISE NOTICE 'sql-v5 chunk6 OK assertion %', spec.trg;
  END LOOP;
  IF to_regclass('public.consents') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='consents' AND cmd='INSERT') THEN
    RAISE EXCEPTION 'wave19: consents INSERT policy still present';
  END IF;
  RAISE NOTICE 'sql-v5 chunk 6 assertions PASS';
END $v5$;

-- Verification (read-only, report these result sets):
SELECT policyname, cmd, roles, qual FROM pg_policies
WHERE schemaname='storage' AND tablename='objects'
ORDER BY policyname;
SELECT tgrelid::regclass AS tbl, tgname FROM pg_trigger
WHERE tgname LIKE '%_force_server_fields' AND NOT tgisinternal ORDER BY 1;
SELECT tablename, policyname, cmd, roles FROM pg_policies
WHERE schemaname='public' AND tablename IN ('lead_captures','email_captures','consents')
ORDER BY tablename, cmd;
