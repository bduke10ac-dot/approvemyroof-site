-- ApproveMyRoof wave19 security 20261211050200 — CHUNK 5 of 6
-- Section: 6 UTM PII slug guard + 7 column-level INSERT grants
-- Source lines 373-452 of app/supabase/migrations/20261211050200_wave19_security.sql (verbatim below)
-- Paste into Supabase SQL editor IN ORDER 1->6. Idempotent: safe to re-run a chunk;
-- do not skip ahead. If a chunk errors, STOP and report the error; do not run later chunks.
-- Prereq: 050100 applied first (sequence 050100 -> 050200 chunks -> 050400).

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

-- =====================================================================
-- 7) Column-level INSERT grants (defense in depth behind the triggers):
--    anon/authenticated may insert only the form fields — not id,
--    status, or created_at. utm_* included only where the column exists.
--    Clients send return=minimal / ignore-duplicates, so no SELECT
--    grant is needed for inserts to succeed.
-- =====================================================================
DO $$
DECLARE
  lead_cols text := 'name, phone, email, property_address, city, zip, note, source, consent_follow_up';
  email_cols text := 'email, source';
  c text;
BEGIN
  FOREACH c IN ARRAY ARRAY['utm_source','utm_medium','utm_campaign','utm_content','utm_term']
  LOOP
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema='public' AND table_name='lead_captures' AND column_name=c) THEN
      lead_cols := lead_cols || ', ' || c;
    END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema='public' AND table_name='email_captures' AND column_name=c) THEN
      email_cols := email_cols || ', ' || c;
    END IF;
  END LOOP;
  EXECUTE 'REVOKE ALL ON public.lead_captures FROM anon, authenticated';
  EXECUTE format('GRANT INSERT (%s) ON public.lead_captures TO anon, authenticated', lead_cols);
  EXECUTE 'GRANT ALL ON public.lead_captures TO service_role';
  EXECUTE 'REVOKE ALL ON public.email_captures FROM anon, authenticated';
  EXECUTE format('GRANT INSERT (%s) ON public.email_captures TO anon, authenticated', email_cols);
  EXECUTE 'GRANT ALL ON public.email_captures TO service_role';
END $$;

