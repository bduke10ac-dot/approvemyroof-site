-- ApproveMyRoof: reviews alert as REVIEW, never inspection lead.
-- Dec 25, 2026. Run in Supabase SQL Editor, project rygksnckojqeponmewax.
-- Idempotent. Prereq: reviews table (attribution migration, done Dec 25)
-- + lead_alert_outbox (Wave19) + pg_net webhook on outbox (done Dec 25).

-- 0. URGENT grant: verified Dec 25 11:45pm CT anon INSERT on reviews
--    returns 401 42501 "permission denied" — policy exists, GRANT does
--    not. Without this the live review form cannot save at all.
grant insert on public.reviews to anon;
-- (select/update/delete stay revoked; RLS policy limits to pending.)

-- 1. Widen outbox kind so reviews / customer-code rows can enqueue.
alter table public.lead_alert_outbox
  drop constraint if exists lead_alert_outbox_kind_check;
alter table public.lead_alert_outbox
  add constraint lead_alert_outbox_kind_check
  check (kind in ('lead_capture','email_capture','review','customer_code'));

-- 2. Enqueue a review alert on every new review (failure-isolated:
--    an alert problem must never reject a homeowner's review).
create or replace function public.enqueue_review_alert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    insert into public.lead_alert_outbox
      (kind, lead_id, source, city, utm_campaign)
    values
      ('review', NEW.id, NEW.source, NEW.city,
       'review-pending' ||
       case when NEW.heard_from is not null
            then '__heard-' || NEW.heard_from else '' end)
    on conflict (kind, lead_id) do nothing;
  exception when others then
    raise warning 'review alert enqueue failed for review %: %', NEW.id, sqlerrm;
  end;
  return NEW;
end;
$$;

revoke all on function public.enqueue_review_alert() from public, anon, authenticated;

drop trigger if exists reviews_enqueue_alert on public.reviews;
create trigger reviews_enqueue_alert
  after insert on public.reviews
  for each row execute function public.enqueue_review_alert();

-- Verify (expect: kind check includes review; 1 trigger row):
-- select pg_get_constraintdef(oid) from pg_constraint
--  where conname = 'lead_alert_outbox_kind_check';
-- select tgname from pg_trigger
--  where tgrelid = 'public.reviews'::regclass
--    and tgname = 'reviews_enqueue_alert';

-- Test + cleanup (run AFTER deploying lead-alert v2):
-- insert into public.reviews (rating, helped, ease, name, city, email,
--   publish_ok, heard_from, source, status)
-- values (5, 'TEST review alert label check, delete me', 'Easy',
--   'Brian Test', 'Hendersonville', 'bduke10ac+reviewalert20261225@gmail.com',
--   false, 'adjuster', 'selftest', 'pending');
-- Expect Brian email subject: ApproveMyRoof — Review pending: Brian Test
-- Cleanup:
-- delete from public.reviews
--  where email = 'bduke10ac+reviewalert20261225@gmail.com';
-- delete from public.lead_alert_outbox
--  where kind = 'review' and source = 'selftest';
-- Honest counts:
-- select (select count(*) from public.reviews) as reviews,
--        (select count(*) from public.lead_alert_outbox
--          where sent_at is null) as pending_alerts;
