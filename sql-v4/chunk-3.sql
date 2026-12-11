-- 050200 sql-v4 CHUNK 3/6. CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- v4 fix: PER-STATEMENT column guards (dynamic EXECUTE). Each trigger/
-- index/check/policy is applied only if every column it references
-- exists; otherwise that one item SKIPS with a NOTICE and the rest of
-- the chunk still runs. No unguarded column reference remains in
-- chunks 2-6, so a missing column (e.g. session_id) can no longer
-- abort the chunk with 42703. If the editor shows a products/stripe
-- insert, it is leftover content from another series: clear, re-paste.
DO $$ BEGIN RAISE NOTICE 'sql-v4 chunk 3 start'; END $$;

DO $v4$
DECLARE missing text;
BEGIN
  SELECT string_agg(c, ',') INTO missing FROM unnest(ARRAY['id','email','source','created_at']) c
  WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='email_captures' AND column_name=c);
  IF to_regclass('public.email_captures') IS NULL OR missing IS NOT NULL THEN
    RAISE NOTICE 'sql-v4 chunk3 SKIP email_captures policy: missing %', coalesce(missing,'(table)');
    RETURN;
  END IF;
  EXECUTE $v4sql$
-- =====================================================================
-- 4) email_captures: force server fields + flood caps + case dedupe.
--    Same spoofing hole as leads (id/created_at). Caps: 500/hour per
--    source and 600/hour global (distinct-email flooding was unbounded;
--    repeat emails dedupe via the unique index). Clients lowercase and
--    the trigger now guarantees it, so 'A@x.com'/'a@x.com' collapse.
-- =====================================================================
ALTER TABLE public.email_captures
  DROP CONSTRAINT IF EXISTS email_captures_source_check;
ALTER TABLE public.email_captures
  ADD CONSTRAINT email_captures_source_check
  CHECK (source IN ('funnel','calculator','measure')) NOT VALID;

ALTER TABLE public.email_captures ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can save one email capture" ON public.email_captures;
CREATE POLICY "Anyone can save one email capture" ON public.email_captures
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    email IS NOT NULL
    AND length(btrim(email)) BETWEEN 5 AND 254
    AND email ~ '^[^@ ]+@[^@ ]+\.[^@ ]+$'
    AND source IN ('funnel','calculator','measure')
  );
  $v4sql$;
END $v4$;

CREATE OR REPLACE FUNCTION public.force_email_capture_server_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count integer;
BEGIN
  NEW.id := gen_random_uuid();
  NEW.created_at := now();
  NEW.email := lower(btrim(NEW.email));

  PERFORM pg_advisory_xact_lock(hashtextextended('email_captures:global', 0));

  SELECT count(*) INTO recent_count
  FROM public.email_captures
  WHERE created_at > now() - interval '1 hour'
    AND source = NEW.source;
  IF recent_count >= 500 THEN
    RAISE EXCEPTION 'email capture rate limit exceeded' USING ERRCODE = 'P0001';
  END IF;

  SELECT count(*) INTO recent_count
  FROM public.email_captures
  WHERE created_at > now() - interval '1 hour';
  IF recent_count >= 600 THEN
    RAISE EXCEPTION 'email capture rate limit exceeded' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;
-- Trigger firing needs no EXECUTE grant; block direct RPC calls.
REVOKE ALL ON FUNCTION public.force_email_capture_server_fields() FROM PUBLIC, anon, authenticated;

DO $v4$
DECLARE
  item record;
  missing text;
BEGIN
  FOR item IN SELECT * FROM (VALUES
    ('email trigger', ARRAY['id','email','source','created_at'],
     $q$DROP TRIGGER IF EXISTS email_captures_force_server_fields ON public.email_captures;
        CREATE TRIGGER email_captures_force_server_fields
          BEFORE INSERT ON public.email_captures
          FOR EACH ROW EXECUTE FUNCTION public.force_email_capture_server_fields()$q$),
    ('email created_at index', ARRAY['created_at'],
     $q$CREATE INDEX IF NOT EXISTS email_captures_created_at_idx
          ON public.email_captures (created_at DESC)$q$),
    ('email source index', ARRAY['source','created_at'],
     $q$CREATE INDEX IF NOT EXISTS email_captures_source_created_at_idx
          ON public.email_captures (source, created_at DESC)$q$),
    -- Drop case-duplicates FIRST (keep oldest), then normalize stored
    -- emails, then the lower(email) unique index (order per v3 note:
    -- lowercasing first would collide with unique(email, source)).
    ('email case dedupe + normalize', ARRAY['id','email','source','created_at'],
     $q$DELETE FROM public.email_captures a
        USING public.email_captures b
        WHERE a.source = b.source
          AND lower(btrim(a.email)) = lower(btrim(b.email))
          AND (a.created_at > b.created_at
               OR (a.created_at = b.created_at AND a.id > b.id));
        UPDATE public.email_captures SET email = lower(btrim(email))
        WHERE email <> lower(btrim(email))$q$),
    ('email lower unique index', ARRAY['email','source'],
     $q$CREATE UNIQUE INDEX IF NOT EXISTS email_captures_lower_email_source_uidx
          ON public.email_captures (lower(email), source)$q$),
    ('email normalized check', ARRAY['email'],
     $q$ALTER TABLE public.email_captures
          DROP CONSTRAINT IF EXISTS email_captures_email_normalized_check;
        ALTER TABLE public.email_captures
          ADD CONSTRAINT email_captures_email_normalized_check
          CHECK (email = lower(btrim(email))) NOT VALID$q$)
  ) AS v(label, cols, stmt) LOOP
    IF to_regclass('public.email_captures') IS NULL THEN
      RAISE NOTICE 'sql-v4 chunk3 SKIP %: email_captures missing', item.label;
      CONTINUE;
    END IF;
    SELECT string_agg(c, ',') INTO missing FROM unnest(item.cols) c
    WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name='email_captures' AND column_name=c);
    IF missing IS NOT NULL THEN
      RAISE NOTICE 'sql-v4 chunk3 SKIP %: email_captures missing column(s) %', item.label, missing;
      CONTINUE;
    END IF;
    BEGIN
      EXECUTE item.stmt;
      RAISE NOTICE 'sql-v4 chunk3 OK %', item.label;
    EXCEPTION WHEN undefined_column OR undefined_table THEN
      RAISE NOTICE 'sql-v4 chunk3 SKIP %: %', item.label, SQLERRM;
    END;
  END LOOP;
  RAISE NOTICE 'sql-v4 chunk 3 done';
END $v4$;
