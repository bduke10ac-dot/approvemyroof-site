# sql-v4 (050200 wave19 security, per-statement guarded)

v3 failure: chunk 2 aborted on a `session_id` index reference
(42703 undefined column). Note: neither 050200 nor sql-v3 contains a
`session_id` reference (grep-verified local + source migration) — the
failing statement was not in the chunk as pushed, same leftover-editor
failure mode as the earlier `role` / `products.amount` errors. v4 makes
that class of failure impossible to abort a chunk regardless of origin:

## What changed vs v3 (audit of chunks 2-6, every column reference)

- **Chunk 2**: was all-or-nothing (one missing column, e.g. `zip`,
  skipped trigger + all indexes + all checks). Now per-item dynamic
  guards: lead trigger (id/status/created_at/email/phone), each index
  separately (created_at; lower(email)+created_at; phone-digits+
  created_at), **session_id index explicitly guarded** — created as
  `lead_captures_session_id_created_idx (session_id, created_at DESC)`
  only if `lead_captures.session_id` exists live, else SKIP NOTICE —
  each shape check separately (email/phone/zip; zip cast `::text` so a
  non-text zip can't error), plus `purchases.stripe_session_id` index
  guarded on table+column. Each item also wrapped in
  `EXCEPTION WHEN undefined_column/undefined_table` → NOTICE, continue.
- **Chunk 3**: policy guard narrowed to the columns it references
  (email/source, was id/email/source/created_at); trigger, both
  indexes, case-dedupe+normalize, lower-email unique index, and
  normalized check each guarded per-item with exception wrap.
- **Chunk 4**: trigger guard now includes `id` (function sets NEW.id;
  v3 omitted it — runtime failure if id missing); index guarded
  separately (user_id/created_at); shape checks type-agnostic
  (`::text` casts — inet `ip_address` would have errored on
  `length(ip_address)`; scope check no longer assumes jsonb) and
  exception-wrapped; `service_role` grant guarded on role existence.
- **Chunk 5**: UTM guard now also requires a text-like column type
  (regex UPDATE/CHECK would fail on a non-text utm_* column);
  `service_role` grant guarded on role existence. Column grants were
  already intersected with existing columns.
- **Chunk 6**: trigger assertions conditional — required only where
  table + referenced columns exist; a legitimately skipped trigger
  reports SKIP NOTICE instead of hard-failing the chunk. Storage and
  consents-INSERT-policy assertions unchanged.
- **Chunk 0**: preflight adds purchases columns + explicit
  session_id/stripe_session_id presence query. **Chunk 1**: unchanged
  except header (already applied; skip).
- Function bodies (chunks 2/3/4) reference NEW.* columns but creation
  does not validate them; triggers are only created when every
  referenced column exists, so no runtime 42703 path remains.

Verified: all 7 chunks + every inner dynamic SQL string parse clean
(pglast / libpg_query). No top-level CREATE INDEX/ALTER/DELETE/UPDATE
outside a guarded EXECUTE in chunks 2-6 (grep).

Run: chunk-0 (report result sets), then chunks 2,3,4,5,6 in order
(chunk 1 already applied), clear editor each time, stop on error,
report OK/SKIP NOTICEs + chunk-6 result sets.
