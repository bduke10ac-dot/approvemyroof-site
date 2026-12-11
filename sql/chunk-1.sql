-- ApproveMyRoof 050200 CHUNK 1 of 6 — v2 hardened Dec 11 2026
-- v1 errored in SQL editor: ERROR 42703 column "role" does not exist.
-- v1 chunk-1 contains zero occurrences of the word role (verified in
-- source AND in the pushed sql/chunk-1.sql, byte-identical), so the
-- error cannot come from this file's text: it came from leftover/
-- selected editor content, a different tab/query, or an object the
-- DDL touched (existing policy/trigger/event-trigger referencing a
-- missing role column). v2 isolates every step in its own DO block
-- with a NOTICE naming the step, and guards column existence, so a
-- failure names its step. Run chunk-0-preflight.sql first.
-- Idempotent. Order: preflight -> 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> verify.

DO $$ BEGIN
  RAISE NOTICE 'chunk1 step A: preconditions';
  IF to_regclass('public.lead_captures') IS NULL
     OR to_regclass('public.email_captures') IS NULL THEN
    RAISE EXCEPTION 'lead_captures/email_captures missing';
  END IF;
END $$;

DO $$ BEGIN
  RAISE NOTICE 'chunk1 step B: drop storage permissive-OR policy';
  IF to_regclass('storage.objects') IS NOT NULL THEN
    EXECUTE 'DROP POLICY IF EXISTS "deny anon/auth all" ON storage.objects';
  END IF;
END $$;

DO $$ BEGIN
  RAISE NOTICE 'chunk1 step C: lead_captures source check';
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='lead_captures'
                AND column_name='source') THEN
    EXECUTE 'ALTER TABLE public.lead_captures DROP CONSTRAINT IF EXISTS lead_captures_source_check';
    EXECUTE $q$ALTER TABLE public.lead_captures ADD CONSTRAINT lead_captures_source_check
      CHECK (source IN ('free-review','calculator','measure','home','funnel')) NOT VALID$q$;
  ELSE
    RAISE EXCEPTION 'lead_captures.source column missing - run preflight';
  END IF;
END $$;

DO $$ BEGIN
  RAISE NOTICE 'chunk1 step D: lead_captures RLS + insert policy';
  EXECUTE 'ALTER TABLE public.lead_captures ENABLE ROW LEVEL SECURITY';
  EXECUTE 'DROP POLICY IF EXISTS "Anyone can submit one lead" ON public.lead_captures';
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='lead_captures'
                AND column_name='consent_follow_up') THEN
    EXECUTE $q$CREATE POLICY "Anyone can submit one lead" ON public.lead_captures
      FOR INSERT TO anon, authenticated
      WITH CHECK (consent_follow_up = true
        AND source IN ('free-review','calculator','measure','home','funnel'))$q$;
  ELSE
    RAISE EXCEPTION 'lead_captures.consent_follow_up column missing - run preflight';
  END IF;
  RAISE NOTICE 'chunk1 DONE';
END $$;
