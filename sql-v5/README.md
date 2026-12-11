# sql-v5 (050200 wave19 security, chunk-6 fix only)

State: sql-v4 chunks 2-5 SUCCEEDED live. v4 chunk 6 assertion failed:
`wave19: storage deny anon/auth all policy still present` — the
chunk-1 `DROP POLICY IF EXISTS "deny anon/auth all" ON storage.objects`
never landed live (chunk 1 was caught in the earlier wrong-series /
leftover-editor runs; a name-mismatched IF EXISTS drop is also a
silent no-op).

## What v5 chunk 6 does

1. **Dynamic exact-name drop**: looks the policy up in `pg_policies`
   (`schemaname='storage'`, `tablename='objects'`,
   `lower(btrim(policyname))='deny anon/auth all'`), logs its stored
   name/cmd/roles/qual as a NOTICE, and drops it via
   `format('DROP POLICY IF EXISTS %I ON storage.objects', policyname)`
   — quoting comes from the stored name, so case/spacing cannot miss.
   Only that one policy is dropped; `own claim-documents rw/read`
   and every other storage policy are untouched.
2. **Re-asserts** everything v4 chunk 6 asserted: storage policy
   absent (post-drop, normalized-name match), lead/email
   force-server-fields triggers present where their columns exist
   (SKIP NOTICE otherwise), no consents INSERT policy.
3. Verification SELECTs: all remaining storage.objects policies,
   force-server-fields triggers, lead/email/consents policies.

Idempotent — safe to re-run; a second run drops nothing and passes.

## Run

Chunks 2-5 are already applied; do NOT re-run them. Clear the
Supabase SQL editor, paste ONLY `chunk-6.sql`, run, stop on error,
report the NOTICEs + the three verification result sets. Expected:
`sql-v5 chunk 6 assertions PASS` and no `deny anon/auth all` row in
the storage policy list.
