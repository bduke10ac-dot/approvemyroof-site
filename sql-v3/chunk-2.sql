-- 050200 sql-v3 CHUNK 2/6. CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- v3 fix: every section is column-guarded (dynamic EXECUTE). A missing
-- table/column SKIPS that section with a NOTICE instead of aborting the
-- chunk (42703). There is NO products insert in 050200 -- if the editor
-- shows one, it is leftover content from another series: clear and re-paste.
DO $$ BEGIN RAISE NOTICE 'sql-v3 chunk 2 start'; END $$;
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

DO $v3$
DECLARE missing text;
BEGIN
  SELECT string_agg(c, ',') INTO missing FROM unnest(ARRAY['id','status','created_at','email','phone','zip']) c
  WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='lead_captures' AND column_name=c);
  IF to_regclass('public.lead_captures') IS NULL OR missing IS NOT NULL THEN
    RAISE NOTICE 'sql-v3 chunk2 SKIP trigger/index/constraints: lead_captures missing columns %', coalesce(missing,'(table)');
    RETURN;
  END IF;
  EXECUTE $v3sql$
DROP TRIGGER IF EXISTS lead_captures_force_server_fields ON public.lead_captures;
CREATE TRIGGER lead_captures_force_server_fields
  BEFORE INSERT ON public.lead_captures
  FOR EACH ROW EXECUTE FUNCTION public.force_lead_capture_server_fields();

-- Indexes backing the flood counts (expression indexes match the
-- trigger predicates).
CREATE INDEX IF NOT EXISTS lead_captures_created_at_idx
  ON public.lead_captures (created_at DESC);
CREATE INDEX IF NOT EXISTS lead_captures_lower_email_created_idx
  ON public.lead_captures (lower(email), created_at DESC);
CREATE INDEX IF NOT EXISTS lead_captures_phone_digits_created_idx
  ON public.lead_captures ((regexp_replace(phone, '\D', '', 'g')), created_at DESC);

-- Extra shape guards (NOT VALID — new rows only). Existing length/source/
-- consent/status CHECKs from 20261211020000 stay as they are.
ALTER TABLE public.lead_captures
  DROP CONSTRAINT IF EXISTS lead_captures_email_normalized_check;
ALTER TABLE public.lead_captures
  ADD CONSTRAINT lead_captures_email_normalized_check
  CHECK (email = lower(btrim(email))) NOT VALID;
ALTER TABLE public.lead_captures
  DROP CONSTRAINT IF EXISTS lead_captures_phone_digits_check;
ALTER TABLE public.lead_captures
  ADD CONSTRAINT lead_captures_phone_digits_check
  CHECK (length(regexp_replace(phone, '\D', '', 'g')) BETWEEN 7 AND 15) NOT VALID;
ALTER TABLE public.lead_captures
  DROP CONSTRAINT IF EXISTS lead_captures_zip_shape_check;
ALTER TABLE public.lead_captures
  ADD CONSTRAINT lead_captures_zip_shape_check
  CHECK (zip IS NULL OR zip ~ '^[0-9]{5}(-[0-9]{4})?$') NOT VALID;
  $v3sql$;
  RAISE NOTICE 'sql-v3 chunk 2 done';
END $v3$;
