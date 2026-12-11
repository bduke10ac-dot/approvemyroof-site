-- 050200 sql-v4 CHUNK 4/6. CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- v4 fix: PER-STATEMENT column guards (dynamic EXECUTE). Each trigger/
-- index/check/policy is applied only if every column it references
-- exists; otherwise that one item SKIPS with a NOTICE and the rest of
-- the chunk still runs. No unguarded column reference remains in
-- chunks 2-6, so a missing column (e.g. session_id) can no longer
-- abort the chunk with 42703. If the editor shows a products/stripe
-- insert, it is leftover content from another series: clear, re-paste.
DO $$ BEGIN RAISE NOTICE 'sql-v4 chunk 4 start'; END $$;

DO $v4$
DECLARE
  col text; expr text;
BEGIN
  IF to_regclass('public.consents') IS NULL THEN
    RAISE NOTICE 'sql-v4 chunk4 SKIP: consents missing'; RETURN;
  END IF;
  EXECUTE 'ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY';
  EXECUTE 'DROP POLICY IF EXISTS "Users can insert their own consents" ON public.consents';
  EXECUTE 'DROP POLICY IF EXISTS "Users can view their own consents" ON public.consents';
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='consents' AND column_name='user_id') THEN
    EXECUTE 'CREATE POLICY "Users can view their own consents" ON public.consents FOR SELECT TO authenticated USING (auth.uid() = user_id)';
  ELSE
    RAISE NOTICE 'sql-v4 chunk4 SKIP view-own policy: no user_id column';
  END IF;
  EXECUTE 'REVOKE ALL ON public.consents FROM anon, authenticated';
  EXECUTE 'GRANT SELECT ON public.consents TO authenticated';
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT ALL ON public.consents TO service_role';
  ELSE
    RAISE NOTICE 'sql-v4 chunk4 SKIP service_role grant: role missing';
  END IF;
  -- shape checks, each only if its column exists
  FOR col, expr IN SELECT * FROM (VALUES
    ('consent_type', $x$consent_type::text ~ '^[a-z0-9_.-]{1,80}$'$x$),
    ('consent_text', $x$length(consent_text::text) BETWEEN 1 AND 2000$x$),
    ('ip_address',   $x$ip_address IS NULL OR length(ip_address::text) <= 60$x$),
    ('user_agent',   $x$user_agent IS NULL OR length(user_agent::text) <= 500$x$),
    ('scope',        $x$scope IS NULL OR pg_column_size(scope) <= 4096$x$)
  ) AS v(c,e) LOOP
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='consents' AND column_name=col) THEN
     BEGIN
      EXECUTE format('ALTER TABLE public.consents DROP CONSTRAINT IF EXISTS %I', 'consents_' ||
        CASE col WHEN 'consent_type' THEN 'type_shape' WHEN 'consent_text' THEN 'text_length'
                 WHEN 'ip_address' THEN 'ip_length' WHEN 'user_agent' THEN 'ua_length' ELSE 'scope_shape' END || '_check');
      EXECUTE format('ALTER TABLE public.consents ADD CONSTRAINT %I CHECK (%s) NOT VALID',
        'consents_' || CASE col WHEN 'consent_type' THEN 'type_shape' WHEN 'consent_text' THEN 'text_length'
                 WHEN 'ip_address' THEN 'ip_length' WHEN 'user_agent' THEN 'ua_length' ELSE 'scope_shape' END || '_check', expr);
     EXCEPTION WHEN undefined_column OR undefined_table OR datatype_mismatch THEN
      RAISE NOTICE 'sql-v4 chunk4 SKIP consents % check: %', col, SQLERRM;
     END;
    ELSE
      RAISE NOTICE 'sql-v4 chunk4 SKIP consents check: no % column', col;
    END IF;
  END LOOP;
END $v4$;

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

DO $v4$
DECLARE missing text;
BEGIN
  IF to_regclass('public.consents') IS NULL THEN
    RAISE NOTICE 'sql-v4 chunk4 SKIP consents trigger/index: consents missing';
    RETURN;
  END IF;
  SELECT string_agg(c, ',') INTO missing FROM unnest(ARRAY['id','user_id','created_at']) c
  WHERE NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='consents' AND column_name=c);
  IF missing IS NULL THEN
    BEGIN
      EXECUTE 'DROP TRIGGER IF EXISTS consents_force_server_fields ON public.consents';
      EXECUTE 'CREATE TRIGGER consents_force_server_fields BEFORE INSERT ON public.consents FOR EACH ROW EXECUTE FUNCTION public.force_consent_server_fields()';
      RAISE NOTICE 'sql-v4 chunk4 OK consents trigger';
    EXCEPTION WHEN undefined_column OR undefined_table THEN
      RAISE NOTICE 'sql-v4 chunk4 SKIP consents trigger: %', SQLERRM;
    END;
  ELSE
    RAISE NOTICE 'sql-v4 chunk4 SKIP consents trigger: missing column(s) %', missing;
  END IF;
  -- index separately: needs only user_id + created_at
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='consents' AND column_name='user_id')
     AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='consents' AND column_name='created_at') THEN
    BEGIN
      EXECUTE 'CREATE INDEX IF NOT EXISTS consents_user_created_idx ON public.consents (user_id, created_at DESC)';
      RAISE NOTICE 'sql-v4 chunk4 OK consents index';
    EXCEPTION WHEN undefined_column OR undefined_table THEN
      RAISE NOTICE 'sql-v4 chunk4 SKIP consents index: %', SQLERRM;
    END;
  ELSE
    RAISE NOTICE 'sql-v4 chunk4 SKIP consents index: user_id/created_at missing';
  END IF;
  RAISE NOTICE 'sql-v4 chunk 4 done';
END $v4$;
