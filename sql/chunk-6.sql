-- ApproveMyRoof wave19 security 20261211050200 — CHUNK 6 of 6
-- Section: 8 post-apply assertions (fails loudly if half-applied)
-- Source lines 453-481 of app/supabase/migrations/20261211050200_wave19_security.sql (verbatim below)
-- Paste into Supabase SQL editor IN ORDER 1->6. Idempotent: safe to re-run a chunk;
-- do not skip ahead. If a chunk errors, STOP and report the error; do not run later chunks.
-- Prereq: 050100 applied first (sequence 050100 -> 050200 chunks -> 050400).

-- =====================================================================
-- 8) Post-apply assertions (fail the migration rather than half-apply).
-- =====================================================================
DO $$
BEGIN
  IF to_regclass('storage.objects') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects'
      AND policyname = 'deny anon/auth all'
  ) THEN
    RAISE EXCEPTION 'wave19: storage "deny anon/auth all" policy still present';
  END IF;

  IF (SELECT count(*) FROM pg_trigger
      WHERE tgrelid IN ('public.lead_captures'::regclass,
                        'public.email_captures'::regclass)
        AND tgname LIKE '%_force_server_fields' AND NOT tgisinternal) <> 2 THEN
    RAISE EXCEPTION 'wave19: lead/email force-server-fields triggers missing';
  END IF;

  IF to_regclass('public.consents') IS NOT NULL AND EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'consents'
      AND cmd = 'INSERT'
  ) THEN
    RAISE EXCEPTION 'wave19: consents INSERT policy still present';
  END IF;
END $$;

