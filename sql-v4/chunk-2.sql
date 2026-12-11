-- 050200 sql-v4 CHUNK 2/6. CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- v4 fix: PER-STATEMENT column guards (dynamic EXECUTE). Each trigger/
-- index/check/policy is applied only if every column it references
-- exists; otherwise that one item SKIPS with a NOTICE and the rest of
-- the chunk still runs. No unguarded column reference remains in
-- chunks 2-6, so a missing column (e.g. session_id) can no longer
-- abort the chunk with 42703. If the editor shows a products/stripe
-- insert, it is leftover content from another series: clear, re-paste.
DO $$ BEGIN RAISE NOTICE 'sql-v4 chunk 2 start'; END $$;
-- =====================================================================
-- 3) lead_captures: force server fields + flood caps (BEFORE INSERT).
--    Anon inserts could previously set status='closed' (lead never
--    surfaces as new), backdate/future-date created_at, or pick the id.
--    The trigger overwrites all three regardless of sender — including
--    service-role inserts (admin status changes are UPDATEs, unaffected;
--    seed/backfill scripts must UPDATE after insert if they need other
--    values).
--    Flood caps (no IP exists at the DB layer):
--      * same email OR same phone digits: 5/hour
--      * whole table: 300/hour (far above current legit volume; bounds
--        distinct-identity flooding and third-party harassment rows.
--        Trade-off: an attacker who burns the global cap blocks legit
--        leads for that hour — captcha/server endpoint is the real fix
--        before paid traffic.)
--    Advisory xact locks close the parallel-insert race where N
--    concurrent transactions all read count < cap. Lead inserts are
--    low-volume, so brief serialization is acceptable.
-- =====================================================================
-- SECURITY DEFINER is required on all three force-* functions below:
-- anon inserts fire them, and anon holds no SELECT on the capture
-- tables, so as invoker the flood-cap count(*) would be
-- permission-denied and every anon lead/email insert would fail
-- (army-2153 migrations audit, Blocker 1). Owner bypasses RLS (tables
-- are not FORCE RLS), so counts see all rows.
CREATE OR REPLACE FUNCTION public.force_lead_capture_server_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count integer;
  phone_digits text := regexp_replace(coalesce(NEW.phone, ''), '\D', '', 'g');
BEGIN
  NEW.id := gen_random_uuid();
  NEW.status := 'new';
  NEW.created_at := now();
  NEW.email := lower(btrim(NEW.email));

  PERFORM pg_advisory_xact_lock(hashtextextended('lead_captures:global', 0));
  PERFORM pg_advisory_xact_lock(hashtextextended('lead_captures:' || NEW.email, 0));
  PERFORM pg_advisory_xact_lock(hashtextextended('lead_captures:phone:' || phone_digits, 0));

  SELECT count(*) INTO recent_count
  FROM public.lead_captures
  WHERE created_at > now() - interval '1 hour'
    AND (lower(email) = NEW.email
         OR (phone_digits <> ''
             AND regexp_replace(phone, '\D', '', 'g') = phone_digits));
  IF recent_count >= 5 THEN
    RAISE EXCEPTION 'lead capture rate limit exceeded' USING ERRCODE = 'P0001';
  END IF;

  SELECT count(*) INTO recent_count
  FROM public.lead_captures
  WHERE created_at > now() - interval '1 hour';
  IF recent_count >= 300 THEN
    RAISE EXCEPTION 'lead capture rate limit exceeded' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;
-- Trigger firing needs no EXECUTE grant; block direct RPC calls.
REVOKE ALL ON FUNCTION public.force_lead_capture_server_fields() FROM PUBLIC, anon, authenticated;

-- v4: per-item guards. Helper pattern repeated inline (no new objects):
-- apply an item only if all columns it references exist on the table.
DO $v4$
DECLARE
  item record;
  missing text;
BEGIN
  FOR item IN SELECT * FROM (VALUES
    ('lead trigger', ARRAY['id','status','created_at','email','phone'],
     $q$DROP TRIGGER IF EXISTS lead_captures_force_server_fields ON public.lead_captures;
        CREATE TRIGGER lead_captures_force_server_fields
          BEFORE INSERT ON public.lead_captures
          FOR EACH ROW EXECUTE FUNCTION public.force_lead_capture_server_fields()$q$),
    ('lead created_at index', ARRAY['created_at'],
     $q$CREATE INDEX IF NOT EXISTS lead_captures_created_at_idx
          ON public.lead_captures (created_at DESC)$q$),
    ('lead lower-email index', ARRAY['email','created_at'],
     $q$CREATE INDEX IF NOT EXISTS lead_captures_lower_email_created_idx
          ON public.lead_captures (lower(email), created_at DESC)$q$),
    ('lead phone-digits index', ARRAY['phone','created_at'],
     $q$CREATE INDEX IF NOT EXISTS lead_captures_phone_digits_created_idx
          ON public.lead_captures ((regexp_replace(phone, '\D', '', 'g')), created_at DESC)$q$),
    -- session_id index: THE v3 failure. Guarded dynamic -- created only
    -- if lead_captures.session_id actually exists live; skipped with a
    -- NOTICE otherwise instead of aborting chunk 2 with 42703.
    ('lead session_id index', ARRAY['session_id','created_at'],
     $q$CREATE INDEX IF NOT EXISTS lead_captures_session_id_created_idx
          ON public.lead_captures (session_id, created_at DESC)$q$),
    ('lead email-normalized check', ARRAY['email'],
     $q$ALTER TABLE public.lead_captures
          DROP CONSTRAINT IF EXISTS lead_captures_email_normalized_check;
        ALTER TABLE public.lead_captures
          ADD CONSTRAINT lead_captures_email_normalized_check
          CHECK (email = lower(btrim(email))) NOT VALID$q$),
    ('lead phone-digits check', ARRAY['phone'],
     $q$ALTER TABLE public.lead_captures
          DROP CONSTRAINT IF EXISTS lead_captures_phone_digits_check;
        ALTER TABLE public.lead_captures
          ADD CONSTRAINT lead_captures_phone_digits_check
          CHECK (length(regexp_replace(phone, '\D', '', 'g')) BETWEEN 7 AND 15) NOT VALID$q$),
    ('lead zip-shape check', ARRAY['zip'],
     $q$ALTER TABLE public.lead_captures
          DROP CONSTRAINT IF EXISTS lead_captures_zip_shape_check;
        ALTER TABLE public.lead_captures
          ADD CONSTRAINT lead_captures_zip_shape_check
          CHECK (zip IS NULL OR zip::text ~ '^[0-9]{5}(-[0-9]{4})?$') NOT VALID$q$)
  ) AS v(label, cols, stmt) LOOP
    IF to_regclass('public.lead_captures') IS NULL THEN
      RAISE NOTICE 'sql-v4 chunk2 SKIP %: lead_captures missing', item.label;
      CONTINUE;
    END IF;
    SELECT string_agg(c, ',') INTO missing FROM unnest(item.cols) c
    WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name='lead_captures' AND column_name=c);
    IF missing IS NOT NULL THEN
      RAISE NOTICE 'sql-v4 chunk2 SKIP %: lead_captures missing column(s) %', item.label, missing;
      CONTINUE;
    END IF;
    BEGIN
      EXECUTE item.stmt;
      RAISE NOTICE 'sql-v4 chunk2 OK %', item.label;
    EXCEPTION WHEN undefined_column OR undefined_table THEN
      RAISE NOTICE 'sql-v4 chunk2 SKIP %: %', item.label, SQLERRM;
    END;
  END LOOP;

  -- purchases.stripe_session_id index (20260717141516), same guard:
  -- only if the table AND column exist live.
  IF to_regclass('public.purchases') IS NOT NULL AND EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema='public' AND table_name='purchases'
         AND column_name='stripe_session_id') THEN
    BEGIN
      EXECUTE 'CREATE INDEX IF NOT EXISTS idx_purchases_session
                 ON public.purchases(stripe_session_id)';
      RAISE NOTICE 'sql-v4 chunk2 OK purchases stripe_session_id index';
    EXCEPTION WHEN undefined_column OR undefined_table THEN
      RAISE NOTICE 'sql-v4 chunk2 SKIP purchases stripe_session_id index: %', SQLERRM;
    END;
  ELSE
    RAISE NOTICE 'sql-v4 chunk2 SKIP purchases stripe_session_id index: table/column missing';
  END IF;
  RAISE NOTICE 'sql-v4 chunk 2 done';
END $v4$;
