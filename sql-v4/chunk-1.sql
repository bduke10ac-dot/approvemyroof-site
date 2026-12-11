-- 050200 sql-v4 CHUNK 1/6. CLEAR editor, paste ONLY this chunk, RUN. Stop on error.
-- v4 fix: PER-STATEMENT column guards (dynamic EXECUTE). Each trigger/
-- index/check/policy is applied only if every column it references
-- exists; otherwise that one item SKIPS with a NOTICE and the rest of
-- the chunk still runs. No unguarded column reference remains in
-- chunks 2-6, so a missing column (e.g. session_id) can no longer
-- abort the chunk with 42703. If the editor shows a products/stripe
-- insert, it is leftover content from another series: clear, re-paste.
DO $$ BEGIN RAISE NOTICE 'sql-v4 chunk 1 start'; END $$;
-- NOTE: chunk 1 already applied OK 2026-12-11 ('chunk 1/6 applied').
-- Re-running is idempotent but unnecessary; start at chunk 2.
-- Wave 19 security (Dec 10, 2026 night review, P0 #6) — REVIEW BEFORE APPLYING.
-- Scope: storage permissive-OR anon CRUD; lead/email capture flood +
-- status/created_at/id spoofing; consents flood/forgery; UTM PII guard.
-- NOT in scope: unknown-admin revoke (s3-verify-revoke-unknown-admin.sql,
-- needs owner confirmation first), customer-code rotation, own-row
-- claims/documents write policies, Stripe env fix.
--
-- Properties:
--   * Idempotent: safe whether or not 20261211040000 (wave18) was applied,
--     and safe to re-run. Wave 19 supersedes wave18's trigger functions
--     (same names) and adds consents + global flood caps + advisory locks.
--   * Fails loudly if lead_captures/email_captures are missing (apply
--     20261211000000 / 20261211010000 / 20261211020000 / 20261211030000
--     first) instead of recording as applied while doing nothing.
--   * New stricter CHECKs are NOT VALID: enforced on new/updated rows,
--     never fail the migration over pre-existing rows. Validate later
--     once the verification queries at the bottom return clean.
--   * Destructive steps are limited to: dropping the storage grant
--     policy, dropping the consents INSERT policy/grants, nulling
--     non-slug utm_* values, and deleting case-variant duplicate
--     email_captures (oldest kept). No table/column drops, no data
--     backfill beyond email lowercasing.
-- Apply via Supabase dashboard SQL editor or `supabase db push`, then run
-- the verification queries at the bottom and the smoke tests in the
-- accompanying report (army-2123/05-security-sql.md).

-- =====================================================================
-- 0) Preconditions
-- =====================================================================
DO $$
BEGIN
  IF to_regclass('public.lead_captures') IS NULL
     OR to_regclass('public.email_captures') IS NULL THEN
    RAISE EXCEPTION 'lead_captures/email_captures missing — apply 20261211000000, 20261211010000, 20261211020000, 20261211030000 before wave19';
  END IF;
END $$;

-- =====================================================================
-- 1) Storage: kill the permissive-OR grant.
--    20260716212822 created policy "deny anon/auth all"
--    FOR ALL TO anon, authenticated USING (bucket_id <> 'claim-documents').
--    Postgres RLS policies are permissive-OR, so despite the name this
--    GRANTS anon/authenticated full CRUD on every bucket EXCEPT
--    claim-documents — including any bucket created in the future.
--    Drop it only. Do NOT drop/recreate "own claim-documents rw" here:
--    it already exists from 20260716221226, and recreating it would
--    silently re-open direct storage writes if this file were re-run
--    after 20261211050300 replaces it with SELECT-only
--    "own claim-documents read" (army-2153 audit, Issue 3). With only
--    the permissive-OR drop, any apply order / re-run converges.
--    No anon storage policy remains.
--    NOTE: a bucket flagged public=true is still readable via its public
--    URL regardless of RLS — check the bucket query at the bottom; this
--    migration deliberately does not flip bucket visibility blind.
-- =====================================================================
DO $$
BEGIN
  IF to_regclass('storage.objects') IS NULL THEN
    RAISE NOTICE 'storage.objects missing — skipping storage policy fix (not a Supabase DB?)';
    RETURN;
  END IF;

  EXECUTE 'DROP POLICY IF EXISTS "deny anon/auth all" ON storage.objects';
  -- Intentionally nothing else: the own-folder policy is left as-is
  -- (20260716221226 rw until 20261211050300 makes it read-only).
END $$;

-- =====================================================================
-- 2) lead_captures: funnel source + insert-only policy (re-asserted).
-- =====================================================================
ALTER TABLE public.lead_captures
  DROP CONSTRAINT IF EXISTS lead_captures_source_check;
ALTER TABLE public.lead_captures
  ADD CONSTRAINT lead_captures_source_check
  CHECK (source IN ('free-review','calculator','measure','home','funnel'))
  NOT VALID;

ALTER TABLE public.lead_captures ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can submit one lead" ON public.lead_captures;
CREATE POLICY "Anyone can submit one lead" ON public.lead_captures
  FOR INSERT TO anon, authenticated
  WITH CHECK (
    consent_follow_up = true
    AND source IN ('free-review','calculator','measure','home','funnel')
  );
