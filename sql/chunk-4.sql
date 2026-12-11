-- ApproveMyRoof wave19 security 20261211050200 — CHUNK 4 of 6
-- Section: 5 consents: service-role-only writes, shape CHECKs, force trigger
-- Source lines 279-372 of app/supabase/migrations/20261211050200_wave19_security.sql (verbatim below)
-- Paste into Supabase SQL editor IN ORDER 1->6. Idempotent: safe to re-run a chunk;
-- do not skip ahead. If a chunk errors, STOP and report the error; do not run later chunks.
-- Prereq: 050100 applied first (sequence 050100 -> 050200 chunks -> 050400).

-- =====================================================================
-- 5) consents: close anon/authenticated forgery + flood.
--    20260717012341 let anon/authenticated INSERT with
--    user_id = auth.uid() OR user_id IS NULL, unbounded lengths, no rate
--    limit — anyone could flood forged consent records, poisoning the
--    proof-of-consent table itself. The only writer in code is the
--    server (reviews.functions.ts via service role), so writes become
--    service-role-only: drop the INSERT policy, revoke INSERT, keep
--    SELECT-own for authenticated. Length/shape CHECKs (NOT VALID) and
--    a force-server-fields trigger remain as backstops if a grant is
--    ever re-added; per-user cap 20/hour (a review submit logs <=3),
--    null-user cap 100/hour.
-- =====================================================================
DO $$
BEGIN
  IF to_regclass('public.consents') IS NULL THEN
    RAISE NOTICE 'consents missing — skipping consents hardening';
    RETURN;
  END IF;

  EXECUTE 'ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY';
  EXECUTE 'DROP POLICY IF EXISTS "Users can insert their own consents" ON public.consents';
  -- Re-assert read-own; no INSERT/UPDATE/DELETE policy for anon/authenticated.
  EXECUTE 'DROP POLICY IF EXISTS "Users can view their own consents" ON public.consents';
  EXECUTE $pol$
    CREATE POLICY "Users can view their own consents"
      ON public.consents FOR SELECT TO authenticated
      USING (auth.uid() = user_id)
  $pol$;
  EXECUTE 'REVOKE ALL ON public.consents FROM anon, authenticated';
  EXECUTE 'GRANT SELECT ON public.consents TO authenticated';
  EXECUTE 'GRANT ALL ON public.consents TO service_role';

  -- Shape guards sized to the server writer (consent_type slugs,
  -- consent_text <= ~250 chars today, ip truncated to 60, UA to 500).
  EXECUTE 'ALTER TABLE public.consents DROP CONSTRAINT IF EXISTS consents_type_shape_check';
  EXECUTE $c$ALTER TABLE public.consents ADD CONSTRAINT consents_type_shape_check
    CHECK (consent_type ~ '^[a-z0-9_.-]{1,80}$') NOT VALID$c$;
  EXECUTE 'ALTER TABLE public.consents DROP CONSTRAINT IF EXISTS consents_text_length_check';
  EXECUTE $c$ALTER TABLE public.consents ADD CONSTRAINT consents_text_length_check
    CHECK (length(consent_text) BETWEEN 1 AND 2000) NOT VALID$c$;
  EXECUTE 'ALTER TABLE public.consents DROP CONSTRAINT IF EXISTS consents_ip_length_check';
  EXECUTE $c$ALTER TABLE public.consents ADD CONSTRAINT consents_ip_length_check
    CHECK (ip_address IS NULL OR length(ip_address) <= 60) NOT VALID$c$;
  EXECUTE 'ALTER TABLE public.consents DROP CONSTRAINT IF EXISTS consents_ua_length_check';
  EXECUTE $c$ALTER TABLE public.consents ADD CONSTRAINT consents_ua_length_check
    CHECK (user_agent IS NULL OR length(user_agent) <= 500) NOT VALID$c$;
  EXECUTE 'ALTER TABLE public.consents DROP CONSTRAINT IF EXISTS consents_scope_shape_check';
  EXECUTE $c$ALTER TABLE public.consents ADD CONSTRAINT consents_scope_shape_check
    CHECK (scope IS NULL OR (jsonb_typeof(scope) = 'object'
                             AND pg_column_size(scope) <= 4096)) NOT VALID$c$;
END $$;

CREATE OR REPLACE FUNCTION public.force_consent_server_fields()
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

  PERFORM pg_advisory_xact_lock(
    hashtextextended('consents:' || coalesce(NEW.user_id::text, 'null-user'), 0));

  SELECT count(*) INTO recent_count
  FROM public.consents
  WHERE created_at > now() - interval '1 hour'
    AND user_id IS NOT DISTINCT FROM NEW.user_id;
  IF (NEW.user_id IS NOT NULL AND recent_count >= 20)
     OR (NEW.user_id IS NULL AND recent_count >= 100) THEN
    RAISE EXCEPTION 'consent rate limit exceeded' USING ERRCODE = 'P0001';
  END IF;

  RETURN NEW;
END;
$$;
-- Trigger firing needs no EXECUTE grant; block direct RPC calls.
REVOKE ALL ON FUNCTION public.force_consent_server_fields() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF to_regclass('public.consents') IS NULL THEN RETURN; END IF;
  EXECUTE 'DROP TRIGGER IF EXISTS consents_force_server_fields ON public.consents';
  EXECUTE 'CREATE TRIGGER consents_force_server_fields
             BEFORE INSERT ON public.consents
             FOR EACH ROW EXECUTE FUNCTION public.force_consent_server_fields()';
  EXECUTE 'CREATE INDEX IF NOT EXISTS consents_user_created_idx
             ON public.consents (user_id, created_at DESC)';
END $$;

