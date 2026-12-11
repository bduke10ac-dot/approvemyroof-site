-- 050200 sql-v3 CHUNK 5/6. CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- v3 fix: every section is column-guarded (dynamic EXECUTE). A missing
-- table/column SKIPS that section with a NOTICE instead of aborting the
-- chunk (42703). There is NO products insert in 050200 -- if the editor
-- shows one, it is leftover content from another series: clear and re-paste.
DO $$ BEGIN RAISE NOTICE 'sql-v3 chunk 5 start'; END $$;
-- =====================================================================
-- 6) UTM PII guard (where the columns exist).
--    Clients slugify to [a-z0-9._-] <= 80, but the DB only capped length,
--    so a direct PostgREST insert could store an email/phone/name in
--    utm_* (then visible in admin portal / CSV export). Enforce slug
--    shape AND reject phone-like all-digit values. Existing non-slug
--    values are nulled first so the constraint can land; clients retry
--    without utm_* on rejection, so legit leads are not lost.
--    Residual: a slug-shaped name ("john-smith") still fits — the DB
--    cannot distinguish it from a campaign slug. That is the feasible
--    limit here; do not put PII in campaign links.
-- =====================================================================
DO $$
DECLARE
  t text;
  c text;
BEGIN
  FOREACH t IN ARRAY ARRAY['lead_captures','email_captures','review_requests','customer_leads']
  LOOP
    IF to_regclass('public.' || t) IS NULL THEN CONTINUE; END IF;
    FOREACH c IN ARRAY ARRAY['utm_source','utm_medium','utm_campaign','utm_content','utm_term']
    LOOP
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = t AND column_name = c
      ) THEN
        EXECUTE format(
          'UPDATE public.%I SET %I = NULL
            WHERE %I IS NOT NULL
              AND (%I !~ ''^[a-z0-9._-]{1,80}$''
                   OR %I ~ ''^[0-9+._-]{7,}$'')',
          t, c, c, c, c
        );
        EXECUTE format(
          'ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I',
          t, t || '_' || c || '_slug_check'
        );
        EXECUTE format(
          'ALTER TABLE public.%I ADD CONSTRAINT %I
             CHECK (%I IS NULL OR (%I ~ ''^[a-z0-9._-]{1,80}$''
                                    AND %I !~ ''^[0-9+._-]{7,}$'')) NOT VALID',
          t, t || '_' || c || '_slug_check', c, c, c
        );
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- 7) Column-level INSERT grants: only columns that actually exist.
DO $v3$
DECLARE
  t text; cols text; wanted text[];
BEGIN
  FOREACH t IN ARRAY ARRAY['lead_captures','email_captures'] LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE NOTICE 'sql-v3 chunk5 SKIP grants: % missing', t; CONTINUE;
    END IF;
    wanted := CASE t WHEN 'lead_captures'
      THEN ARRAY['name','phone','email','property_address','city','zip','note','source','consent_follow_up','utm_source','utm_medium','utm_campaign','utm_content','utm_term']
      ELSE ARRAY['email','source','utm_source','utm_medium','utm_campaign','utm_content','utm_term'] END;
    SELECT string_agg(quote_ident(c), ', ' ORDER BY array_position(wanted, c)) INTO cols
    FROM unnest(wanted) c
    WHERE EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema='public' AND table_name=t AND column_name=c);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    IF cols IS NOT NULL THEN
      EXECUTE format('GRANT INSERT (%s) ON public.%I TO anon, authenticated', cols, t);
    END IF;
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    RAISE NOTICE 'sql-v3 chunk5 grants %: %', t, coalesce(cols,'(none)');
  END LOOP;
  RAISE NOTICE 'sql-v3 chunk 5 done';
END $v3$;
