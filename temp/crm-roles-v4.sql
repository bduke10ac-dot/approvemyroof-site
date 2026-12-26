-- ApproveMyRoof CRM roles v4 — COMPATIBLE with ACTUAL live schema (Dec 26, 2026)
-- Live v1 (crm-backend.sql): crm_orgs / crm_members(role owner|admin|member) /
-- crm_jobs / crm_inbox; helpers crm_is_member / crm_is_admin.
-- Product names map onto live values: master=owner, manager=admin, sales=member.
-- This file = roles v2 + canvass merged, atomic, idempotent, safe after a
-- partial/failed v2 run (adds missing drop-policy guard). Existing inbox/jobs
-- rows untouched except assignment backfill to org owner. Run whole file once
-- in Supabase SQL editor, project rygksnckojqeponmewax.
begin;
do $$ begin
  if to_regclass('public.crm_orgs') is null or to_regclass('public.crm_members') is null
     or to_regclass('public.crm_jobs') is null or to_regclass('public.crm_inbox') is null then
    raise exception 'live CRM v1 tables missing - run crm-backend.sql first';
  end if;
end $$;

-- ApproveMyRoof CRM roles v2 — master-controller migration (Brian spec Dec 26, 2026)
-- ADDITIVE: run AFTER crm-backend.sql (v1) in Supabase SQL editor,
-- project rygksnckojqeponmewax. Safe to re-run (idempotent guards throughout).
--
-- Role model (DB value -> product name):
--   owner  -> Master   (sees all, assigns, delete, export, pricing settings, seats)
--   admin  -> Manager  (sees all, assigns/reassigns, dashboard; no delete/seats/settings)
--   member -> Sales    (sees ONLY jobs/leads assigned to them — enforced by RLS)
-- Unassigned website leads are visible to Master/Manager only. Assignment is a
-- lock: first assign/claim wins; deliberate reassign needs force=true.
-- No anon access anywhere. All writes that cross users go through
-- security-definer RPCs that check the caller's role server-side.


-- ---------- v4 fix: normalize public.profiles.role BEFORE constraint ----------
-- v3 rolled back: profiles_role_check violated by existing values outside
-- admin/office/rep/viewer. Map legacy/product names, unknown -> viewer.
do $$
begin
  if to_regclass('public.profiles') is not null
     and exists (select 1 from information_schema.columns
                  where table_schema='public' and table_name='profiles' and column_name='role') then
    alter table public.profiles drop constraint if exists profiles_role_check;
    update public.profiles set role = case lower(trim(coalesce(role,'')))
      when 'admin' then 'admin'
      when 'owner' then 'admin'
      when 'master' then 'admin'
      when 'office' then 'office'
      when 'manager' then 'office'
      when 'rep' then 'rep'
      when 'member' then 'rep'
      when 'sales' then 'rep'
      when 'viewer' then 'viewer'
      else 'viewer' end;
    alter table public.profiles alter column role set default 'viewer';
    alter table public.profiles alter column role set not null;
    alter table public.profiles add constraint profiles_role_check
      check (role in ('admin','office','rep','viewer'));
  end if;
end $$;

create extension if not exists pgcrypto;

-- ---------- columns ----------
alter table public.crm_orgs  add column if not exists settings jsonb not null default '{}'::jsonb;
alter table public.crm_orgs  add column if not exists seats_limit int not null default 25;
alter table public.crm_jobs  add column if not exists assigned_to uuid;
alter table public.crm_jobs  add column if not exists assigned_by uuid;
alter table public.crm_jobs  add column if not exists assigned_at timestamptz;
alter table public.crm_jobs  add column if not exists source text;
alter table public.crm_inbox add column if not exists assigned_to uuid;
alter table public.crm_inbox add column if not exists assigned_by uuid;
alter table public.crm_inbox add column if not exists assigned_at timestamptz;

-- ---------- new tables ----------
create table if not exists public.crm_invites(
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.crm_orgs(id) on delete cascade,
  email text not null,
  role text not null default 'member' check(role in ('admin','member')),
  status text not null default 'pending' check(status in ('pending','accepted','revoked')),
  invited_by uuid, created_at timestamptz default now(),
  expires_at timestamptz default now() + interval '30 days',
  accepted_at timestamptz, accepted_by uuid);
create unique index if not exists crm_invites_pending_uniq
  on public.crm_invites(org_id, lower(email)) where status='pending';
create index if not exists crm_invites_email_idx on public.crm_invites(lower(email)) where status='pending';

create table if not exists public.crm_notifications(
  id uuid primary key default gen_random_uuid(),
  org_id uuid references public.crm_orgs(id) on delete cascade,
  user_id uuid not null, kind text not null default 'info',
  title text not null, body text,
  job_id uuid references public.crm_jobs(id) on delete set null,
  inbox_id uuid references public.crm_inbox(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz default now());
create index if not exists crm_notifications_user_idx
  on public.crm_notifications(user_id, is_read, created_at desc);

create table if not exists public.crm_activity(
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.crm_orgs(id) on delete cascade,
  job_id uuid references public.crm_jobs(id) on delete set null,
  inbox_id uuid references public.crm_inbox(id) on delete set null,
  actor uuid, actor_email text, action text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz default now());
create index if not exists crm_activity_job_idx on public.crm_activity(job_id, created_at desc);
create index if not exists crm_activity_org_idx on public.crm_activity(org_id, created_at desc);

create index if not exists crm_jobs_org_assigned_idx on public.crm_jobs(org_id, assigned_to);
create index if not exists crm_jobs_org_stage_idx    on public.crm_jobs(org_id, stage);
create index if not exists crm_inbox_org_status_idx  on public.crm_inbox(org_id, status, assigned_to);

-- ---------- backfill (v1 rows stay visible to their owner) ----------
update public.crm_jobs j set assigned_to = m.user_id
  from public.crm_members m
 where j.assigned_to is null and m.org_id = j.org_id and m.role='owner';
update public.crm_jobs set source = coalesce(source, data->>'source', 'Website') where source is null;
update public.crm_inbox set assigned_to = claimed_by
 where assigned_to is null and claimed_by is not null;

-- ---------- role helpers (security definer: no RLS recursion) ----------
create or replace function public.crm_role(p_org uuid) returns text
language sql stable security definer set search_path=public as $$
  select case role when 'owner' then 'master' when 'admin' then 'manager' else 'member' end
    from public.crm_members where org_id=p_org and user_id=auth.uid() $$;
create or replace function public.crm_is_member(p_org uuid) returns boolean
language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.crm_members where org_id=p_org and user_id=auth.uid()) $$;
create or replace function public.crm_is_master(p_org uuid) returns boolean
language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.crm_members
                 where org_id=p_org and user_id=auth.uid() and role='owner') $$;
-- manager-or-master (keeps v1 name crm_is_admin working with new meaning)
create or replace function public.crm_is_admin(p_org uuid) returns boolean
language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.crm_members
                 where org_id=p_org and user_id=auth.uid() and role in ('owner','admin')) $$;
revoke all on function public.crm_role(uuid), public.crm_is_member(uuid),
  public.crm_is_master(uuid), public.crm_is_admin(uuid) from anon, public;
grant execute on function public.crm_role(uuid), public.crm_is_member(uuid),
  public.crm_is_master(uuid), public.crm_is_admin(uuid) to authenticated;

-- ---------- RLS: rewrite every policy ----------
alter table public.crm_orgs          enable row level security;
alter table public.crm_members       enable row level security;
alter table public.crm_jobs          enable row level security;
alter table public.crm_inbox         enable row level security;
alter table public.crm_invites       enable row level security;
alter table public.crm_notifications enable row level security;
alter table public.crm_activity      enable row level security;
revoke all on public.crm_orgs, public.crm_members, public.crm_jobs, public.crm_inbox,
  public.crm_invites, public.crm_notifications, public.crm_activity from anon;
grant select, insert, update, delete on public.crm_orgs, public.crm_members,
  public.crm_jobs, public.crm_inbox, public.crm_invites,
  public.crm_notifications, public.crm_activity to authenticated;

-- orgs: members read (incl. pricing settings); master updates; create/delete via RPC only
drop policy if exists crm_orgs_member on public.crm_orgs;
drop policy if exists crm_orgs_select on public.crm_orgs;
create policy crm_orgs_select on public.crm_orgs for select to authenticated
  using (public.crm_is_member(id));
drop policy if exists crm_orgs_master_update on public.crm_orgs;
create policy crm_orgs_master_update on public.crm_orgs for update to authenticated
  using (public.crm_is_master(id)) with check (public.crm_is_master(id));

-- members: master/manager see the team; a member sees only their own row.
-- Seat changes are master-only (and normally via RPCs below).
drop policy if exists crm_members_member on public.crm_members;
drop policy if exists crm_members_admin_write on public.crm_members;
drop policy if exists crm_members_select on public.crm_members;
create policy crm_members_select on public.crm_members for select to authenticated
  using (public.crm_is_admin(org_id) or user_id = auth.uid());
drop policy if exists crm_members_master_write on public.crm_members;
-- insert/delete only: role changes go through crm_set_member_role so the
-- last-master guard cannot be bypassed by a direct table update.
drop policy if exists crm_members_master_insert on public.crm_members;
create policy crm_members_master_insert on public.crm_members for insert to authenticated
  with check (public.crm_is_master(org_id));
drop policy if exists crm_members_master_delete on public.crm_members;
create policy crm_members_master_delete on public.crm_members for delete to authenticated
  using (public.crm_is_master(org_id));

-- jobs: THE isolation rule.
--   master/manager: every job in the org.
--   member: only assigned_to = them. Insert only as self; update only own
--   and cannot reassign (with-check pins assigned_to); delete master only.
drop policy if exists crm_jobs_member on public.crm_jobs;
drop policy if exists crm_jobs_select on public.crm_jobs;
create policy crm_jobs_select on public.crm_jobs for select to authenticated
  using (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and assigned_to = auth.uid()));
drop policy if exists crm_jobs_insert on public.crm_jobs;
create policy crm_jobs_insert on public.crm_jobs for insert to authenticated
  with check (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and assigned_to = auth.uid()));
drop policy if exists crm_jobs_update on public.crm_jobs;
create policy crm_jobs_update on public.crm_jobs for update to authenticated
  using (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and assigned_to = auth.uid()))
  with check (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and assigned_to = auth.uid()));
drop policy if exists crm_jobs_delete on public.crm_jobs;
create policy crm_jobs_delete on public.crm_jobs for delete to authenticated
  using (public.crm_is_master(org_id));

-- inbox: unassigned leads = master/manager ONLY (seen first by master).
-- A member sees a lead only after it is assigned to them. Direct writes are
-- master/manager; claim/assign/convert/dismiss go through RPCs.
drop policy if exists crm_inbox_member on public.crm_inbox;
drop policy if exists crm_inbox_select on public.crm_inbox;
create policy crm_inbox_select on public.crm_inbox for select to authenticated
  using (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and assigned_to = auth.uid())
         or (org_id is null
             and lower(coalesce(auth.jwt()->>'email','')) = 'bduke10ac@gmail.com'));
drop policy if exists crm_inbox_admin_write on public.crm_inbox;
create policy crm_inbox_admin_write on public.crm_inbox for update to authenticated
  using (public.crm_is_admin(org_id)) with check (public.crm_is_admin(org_id));
drop policy if exists crm_inbox_master_delete on public.crm_inbox;
create policy crm_inbox_master_delete on public.crm_inbox for delete to authenticated
  using (public.crm_is_master(org_id));
-- (no insert policy: website captures arrive via the v1 security-definer trigger)

-- invites: master manages seats; manager can view pending; nobody else.
drop policy if exists crm_invites_select on public.crm_invites;
create policy crm_invites_select on public.crm_invites for select to authenticated
  using (public.crm_is_admin(org_id));
drop policy if exists crm_invites_master_write on public.crm_invites;
create policy crm_invites_master_write on public.crm_invites for all to authenticated
  using (public.crm_is_master(org_id)) with check (public.crm_is_master(org_id));

-- notifications: own only. Created by definer triggers/RPCs, never directly.
drop policy if exists crm_notifications_select on public.crm_notifications;
create policy crm_notifications_select on public.crm_notifications for select to authenticated
  using (user_id = auth.uid());
drop policy if exists crm_notifications_update on public.crm_notifications;
create policy crm_notifications_update on public.crm_notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists crm_notifications_delete on public.crm_notifications;
create policy crm_notifications_delete on public.crm_notifications for delete to authenticated
  using (user_id = auth.uid());

-- activity: master/manager all; member only for jobs assigned to them (or own actions).
drop policy if exists crm_activity_select on public.crm_activity;
create policy crm_activity_select on public.crm_activity for select to authenticated
  using (public.crm_is_admin(org_id)
         or actor = auth.uid()
         or exists (select 1 from public.crm_jobs j
                     where j.id = crm_activity.job_id and j.assigned_to = auth.uid()));

-- ---------- defaults + audit/notification triggers ----------
-- A member creating a job owns it; master/manager may create unassigned.
create or replace function public.crm_jobs_defaults() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if NEW.assigned_to is null and auth.uid() is not null
     and public.crm_role(NEW.org_id) = 'member' then
    NEW.assigned_to := auth.uid();
  end if;
  if NEW.assigned_to is not null and (TG_OP='INSERT' or OLD.assigned_to is distinct from NEW.assigned_to) then
    NEW.assigned_by := coalesce(auth.uid(), NEW.assigned_by);
    NEW.assigned_at := now();
  end if;
  NEW.source := coalesce(NEW.source, NEW.data->>'source');
  NEW.updated_at := now();
  return NEW;
end $$;
drop trigger if exists crm_jobs_defaults_trg on public.crm_jobs;
create trigger crm_jobs_defaults_trg before insert or update on public.crm_jobs
  for each row execute function public.crm_jobs_defaults();

create or replace function public.crm_log(p_org uuid, p_job uuid, p_inbox uuid,
  p_action text, p_detail jsonb) returns void
language sql security definer set search_path=public as $$
  insert into public.crm_activity(org_id, job_id, inbox_id, actor, actor_email, action, detail)
  values (p_org, p_job, p_inbox, auth.uid(),
          lower(coalesce(auth.jwt()->>'email','')), p_action, coalesce(p_detail,'{}'::jsonb)) $$;

create or replace function public.crm_notify(p_org uuid, p_user uuid, p_kind text,
  p_title text, p_body text, p_job uuid, p_inbox uuid) returns void
language sql security definer set search_path=public as $$
  insert into public.crm_notifications(org_id, user_id, kind, title, body, job_id, inbox_id)
  select p_org, p_user, p_kind, p_title, p_body, p_job, p_inbox
   where p_user is not null and p_user is distinct from auth.uid() $$;

create or replace function public.crm_jobs_audit() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if TG_OP = 'INSERT' then
    perform public.crm_log(NEW.org_id, NEW.id, null, 'job_created',
      jsonb_build_object('name', NEW.name, 'stage', NEW.stage, 'assigned_to', NEW.assigned_to));
    perform public.crm_notify(NEW.org_id, NEW.assigned_to, 'assigned',
      'New job assigned to you', NEW.name, NEW.id, null);
    return NEW;
  elsif TG_OP = 'UPDATE' then
    if OLD.assigned_to is distinct from NEW.assigned_to then
      perform public.crm_log(NEW.org_id, NEW.id, null, 'job_assigned',
        jsonb_build_object('name', NEW.name, 'from', OLD.assigned_to, 'to', NEW.assigned_to));
      perform public.crm_notify(NEW.org_id, NEW.assigned_to, 'assigned',
        'Job assigned to you', NEW.name, NEW.id, null);
    end if;
    if OLD.stage is distinct from NEW.stage then
      perform public.crm_log(NEW.org_id, NEW.id, null, 'stage_changed',
        jsonb_build_object('name', NEW.name, 'from', OLD.stage, 'to', NEW.stage));
    end if;
    if OLD.estimate is distinct from NEW.estimate then
      perform public.crm_log(NEW.org_id, NEW.id, null, 'estimate_changed',
        jsonb_build_object('name', NEW.name, 'from', OLD.estimate, 'to', NEW.estimate));
    end if;
    return NEW;
  else -- DELETE (master only by RLS; snapshot survives via detail)
    perform public.crm_log(OLD.org_id, null, null, 'job_deleted',
      jsonb_build_object('name', OLD.name, 'stage', OLD.stage, 'estimate', OLD.estimate));
    return OLD;
  end if;
end $$;
drop trigger if exists crm_jobs_audit_trg on public.crm_jobs;
create trigger crm_jobs_audit_trg after insert or update or delete on public.crm_jobs
  for each row execute function public.crm_jobs_audit();

create or replace function public.crm_inbox_audit() returns trigger
language plpgsql security definer set search_path=public as $$
declare r record; v_who text;
begin
  v_who := coalesce(NEW.payload->>'name', NEW.payload->>'email', 'Website lead');
  if TG_OP = 'INSERT' or (OLD.org_id is null and NEW.org_id is not null) then
    if NEW.org_id is not null then
      for r in select user_id from public.crm_members
                where org_id = NEW.org_id and role in ('owner','admin') loop
        perform public.crm_notify(NEW.org_id, r.user_id, 'new_lead',
          'New website lead waiting', v_who, null, NEW.id);
      end loop;
      perform public.crm_log(NEW.org_id, null, NEW.id, 'lead_received',
        jsonb_build_object('who', v_who, 'source_table', NEW.source_table));
    end if;
    return NEW;
  elsif TG_OP = 'UPDATE' then
    if OLD.assigned_to is distinct from NEW.assigned_to and NEW.assigned_to is not null then
      perform public.crm_log(NEW.org_id, NEW.job_id, NEW.id, 'lead_assigned',
        jsonb_build_object('who', v_who, 'from', OLD.assigned_to, 'to', NEW.assigned_to));
      perform public.crm_notify(NEW.org_id, NEW.assigned_to, 'assigned',
        'Website lead assigned to you', v_who || ' — open your CRM inbox', null, NEW.id);
    end if;
    if OLD.status is distinct from NEW.status then
      perform public.crm_log(NEW.org_id, NEW.job_id, NEW.id, 'lead_' || NEW.status,
        jsonb_build_object('who', v_who, 'from', OLD.status));
    end if;
    return NEW;
  end if;
  return NEW;
end $$;
drop trigger if exists crm_inbox_audit_trg on public.crm_inbox;
create trigger crm_inbox_audit_trg after insert or update on public.crm_inbox
  for each row execute function public.crm_inbox_audit();

-- ---------- bootstrap + invite acceptance ----------
-- v2: pending invites matching the signed-in email are accepted FIRST, so an
-- invited rep lands in the company org instead of spawning a personal one.
create or replace function public.crm_accept_invites() returns int
language plpgsql security definer set search_path=public as $$
declare v_email text := lower(coalesce(auth.jwt()->>'email','')); v_n int := 0; r record;
begin
  if auth.uid() is null or v_email = '' then return 0; end if;
  for r in select * from public.crm_invites
            where lower(email) = v_email and status = 'pending' and expires_at > now() loop
    insert into public.crm_members(org_id, user_id, email, role)
      values (r.org_id, auth.uid(), v_email, r.role) on conflict (org_id, user_id) do nothing;
    update public.crm_invites set status='accepted', accepted_at=now(), accepted_by=auth.uid()
      where id = r.id;
    perform public.crm_log(r.org_id, null, null, 'invite_accepted',
      jsonb_build_object('email', v_email, 'role', r.role));
    perform public.crm_notify(r.org_id, r.invited_by, 'team',
      'Team member joined', v_email || ' accepted their invite', null, null);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;

create or replace function public.crm_bootstrap() returns uuid
language plpgsql security definer set search_path=public as $$
declare v_email text := lower(coalesce(auth.jwt()->>'email',''));
        v_org uuid; v_slug text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  perform public.crm_accept_invites();
  if v_email = 'bduke10ac@gmail.com' then
    v_slug := 'approvemyroof-owner';
    insert into public.crm_orgs(slug, name, owner_email)
      values (v_slug, 'ApproveMyRoof (Brian)', v_email) on conflict (slug) do nothing;
    select id into v_org from public.crm_orgs where slug = v_slug;
    insert into public.crm_members(org_id, user_id, email, role)
      values (v_org, auth.uid(), v_email, 'owner') on conflict do nothing;
    update public.crm_inbox set org_id = v_org where org_id is null;
    return v_org;
  end if;
  -- company org (invited) wins over a personal partner org
  select m.org_id into v_org from public.crm_members m
    join public.crm_orgs o on o.id = m.org_id
   where m.user_id = auth.uid() and o.slug not like 'partner-%'
   order by m.created_at limit 1;
  if v_org is not null then return v_org; end if;
  select org_id into v_org from public.crm_members
   where user_id = auth.uid() order by created_at limit 1;
  if v_org is not null then return v_org; end if;
  v_slug := 'partner-' || auth.uid()::text;
  insert into public.crm_orgs(slug, name, owner_email)
    values (v_slug, 'Partner workspace', v_email) on conflict (slug) do nothing;
  select id into v_org from public.crm_orgs where slug = v_slug;
  insert into public.crm_members(org_id, user_id, email, role)
    values (v_org, auth.uid(), v_email, 'owner') on conflict do nothing;
  return v_org;
end $$;

-- Who am I + every org I belong to (frontend role/org switcher)
create or replace function public.crm_me() returns jsonb
language plpgsql security definer set search_path=public as $$
declare v_default uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  v_default := public.crm_bootstrap();
  return jsonb_build_object(
    'user_id', auth.uid(),
    'email', lower(coalesce(auth.jwt()->>'email','')),
    'default_org', v_default,
    'orgs', coalesce((select jsonb_agg(jsonb_build_object(
        'org_id', o.id, 'name', o.name, 'slug', o.slug,
        'role', public.crm_role(o.id), 'settings', o.settings,
        'seats_limit', o.seats_limit) order by o.created_at)
      from public.crm_members m join public.crm_orgs o on o.id = m.org_id
     where m.user_id = auth.uid()), '[]'::jsonb));
end $$;

-- ---------- seat management (master only) ----------
create or replace function public.crm_invite_member(p_org uuid, p_email text, p_role text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_email text := lower(trim(coalesce(p_email,''))); v_id uuid; v_seats int; v_limit int;
begin
  if not public.crm_is_master(p_org) then raise exception 'master only: seat management'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid email'; end if;
  p_role := case lower(coalesce(p_role,'')) when 'manager' then 'admin' when 'admin' then 'admin' when 'sales' then 'member' when 'member' then 'member' else p_role end;
  if p_role not in ('admin','member') then raise exception 'invite role must be manager or member'; end if;
  select count(*) into v_seats from public.crm_members where org_id = p_org;
  select seats_limit into v_limit from public.crm_orgs where id = p_org;
  if v_seats >= coalesce(v_limit, 25) then raise exception 'seat limit reached (%/%)', v_seats, v_limit; end if;
  if exists (select 1 from public.crm_members where org_id=p_org and lower(email)=v_email) then
    raise exception 'already on the team'; end if;
  insert into public.crm_invites(org_id, email, role, invited_by)
    values (p_org, v_email, p_role, auth.uid())
  on conflict (org_id, lower(email)) where status='pending'
    do update set role=excluded.role, invited_by=auth.uid(),
                  expires_at=now() + interval '30 days', created_at=now()
  returning id into v_id;
  perform public.crm_log(p_org, null, null, 'invite_sent',
    jsonb_build_object('email', v_email, 'role', p_role));
  return v_id;
end $$;

create or replace function public.crm_revoke_invite(p_invite uuid) returns void
language plpgsql security definer set search_path=public as $$
declare v_org uuid;
begin
  select org_id into v_org from public.crm_invites where id = p_invite;
  if v_org is null then raise exception 'invite not found'; end if;
  if not public.crm_is_master(v_org) then raise exception 'master only'; end if;
  update public.crm_invites set status='revoked' where id=p_invite and status='pending';
end $$;

create or replace function public.crm_set_member_role(p_org uuid, p_user uuid, p_role text)
returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.crm_is_master(p_org) then raise exception 'master only: seat management'; end if;
  p_role := case lower(coalesce(p_role,'')) when 'master' then 'owner' when 'manager' then 'admin' when 'sales' then 'member' else lower(coalesce(p_role,'')) end;
  if p_role not in ('owner','admin','member') then raise exception 'bad role'; end if;
  if p_role <> 'owner' and not exists (select 1 from public.crm_members
      where org_id=p_org and role='owner' and user_id <> p_user) then
    raise exception 'cannot demote the last master'; end if;
  update public.crm_members set role=p_role where org_id=p_org and user_id=p_user;
  if not found then raise exception 'member not found'; end if;
  perform public.crm_log(p_org, null, null, 'role_changed',
    jsonb_build_object('user', p_user, 'role', p_role));
  perform public.crm_notify(p_org, p_user, 'team', 'Your CRM role changed',
    'You are now: ' || case p_role when 'owner' then 'Master' when 'admin' then 'Manager' else 'Sales member' end,
    null, null);
end $$;

create or replace function public.crm_remove_member(p_org uuid, p_user uuid) returns void
language plpgsql security definer set search_path=public as $$
declare v_email text;
begin
  if not public.crm_is_master(p_org) then raise exception 'master only: seat management'; end if;
  if p_user = auth.uid() then raise exception 'cannot remove yourself'; end if;
  if not exists (select 1 from public.crm_members
      where org_id=p_org and role='owner' and user_id <> p_user)
     and exists (select 1 from public.crm_members
      where org_id=p_org and role='owner' and user_id = p_user) then
    raise exception 'cannot remove the last master'; end if;
  select email into v_email from public.crm_members where org_id=p_org and user_id=p_user;
  if v_email is null and not exists (select 1 from public.crm_members where org_id=p_org and user_id=p_user) then
    raise exception 'member not found'; end if;
  -- their work returns to the unassigned pool (master/manager visible only)
  update public.crm_jobs  set assigned_to=null where org_id=p_org and assigned_to=p_user
    and stage not in ('Collected','Lost');
  update public.crm_inbox set assigned_to=null, status='new'
   where org_id=p_org and assigned_to=p_user and status in ('new','claimed');
  delete from public.crm_members where org_id=p_org and user_id=p_user;
  perform public.crm_log(p_org, null, null, 'member_removed',
    jsonb_build_object('email', v_email, 'user', p_user));
end $$;

-- ---------- assignment lock: first claim/assign wins ----------
create or replace function public.crm_assign_inbox(p_inbox uuid, p_user uuid,
  p_force boolean default false) returns void
language plpgsql security definer set search_path=public as $$
declare v_org uuid; v_cur uuid; v_status text;
begin
  select org_id, assigned_to, status into v_org, v_cur, v_status
    from public.crm_inbox where id = p_inbox for update;
  if v_org is null then raise exception 'lead not found (or not in a workspace yet)'; end if;
  if not public.crm_is_admin(v_org) then
    raise exception 'only master/manager can assign leads'; end if;
  if v_status in ('converted','dismissed') then raise exception 'lead already %', v_status; end if;
  if not exists (select 1 from public.crm_members where org_id=v_org and user_id=p_user) then
    raise exception 'assignee is not on this team'; end if;
  if v_cur is not null and v_cur <> p_user and not coalesce(p_force,false) then
    raise exception 'already assigned — first assignment wins (use reassign to move it)'; end if;
  update public.crm_inbox
     set assigned_to=p_user, assigned_by=auth.uid(), assigned_at=now(), status='claimed'
   where id=p_inbox;
end $$;

create or replace function public.crm_claim_inbox(p_inbox uuid) returns void
language plpgsql security definer set search_path=public as $$
declare v_org uuid;
begin
  select org_id into v_org from public.crm_inbox where id=p_inbox;
  if v_org is null or not public.crm_is_admin(v_org) then
    raise exception 'only master/manager can claim from the unassigned inbox'; end if;
  update public.crm_inbox
     set assigned_to=auth.uid(), assigned_by=auth.uid(), assigned_at=now(), status='claimed'
   where id=p_inbox and assigned_to is null and status='new';
  if not found then raise exception 'already claimed — first claim wins'; end if;
end $$;

create or replace function public.crm_assign_job(p_job uuid, p_user uuid,
  p_force boolean default false) returns void
language plpgsql security definer set search_path=public as $$
declare v_org uuid; v_cur uuid;
begin
  select org_id, assigned_to into v_org, v_cur from public.crm_jobs where id=p_job for update;
  if v_org is null then raise exception 'job not found'; end if;
  if not public.crm_is_admin(v_org) then
    raise exception 'only master/manager can assign jobs'; end if;
  if p_user is not null and not exists
     (select 1 from public.crm_members where org_id=v_org and user_id=p_user) then
    raise exception 'assignee is not on this team'; end if;
  if v_cur is not null and p_user is not null and v_cur <> p_user and not coalesce(p_force,false) then
    raise exception 'already assigned — first assignment wins (use reassign to move it)'; end if;
  update public.crm_jobs set assigned_to=p_user where id=p_job;
end $$;

create or replace function public.crm_convert_inbox(p_inbox uuid) returns uuid
language plpgsql security definer set search_path=public as $$
declare v record; v_job uuid; v_name text;
begin
  select * into v from public.crm_inbox where id=p_inbox for update;
  if v.id is null then raise exception 'lead not found'; end if;
  if v.status='converted' and v.job_id is not null then return v.job_id; end if;
  if v.status='dismissed' then raise exception 'lead was dismissed'; end if;
  if not (public.crm_is_admin(v.org_id) or v.assigned_to = auth.uid()) then
    raise exception 'this lead is not assigned to you'; end if;
  v_name := coalesce(v.payload->>'name', v.payload->>'email', 'Website lead');
  insert into public.crm_jobs(org_id, created_by, client_id, name, stage, source,
      assigned_to, follow_up, data)
  values (v.org_id, auth.uid(), 'inbox-'||v.id::text, v_name, 'New Lead', 'Website',
      coalesce(v.assigned_to, auth.uid()), null,
      jsonb_build_object(
        'name', v_name, 'email', coalesce(v.payload->>'email',''),
        'phone', coalesce(v.payload->>'phone',''),
        'address', trim(both ', ' from concat_ws(', ', v.payload->>'address',
                        v.payload->>'city', v.payload->>'zip')),
        'stage','New Lead','source','Website',
        'notes','From website '||v.source_table
                 || coalesce(' · heard via '||(v.payload->>'heard_from'),'')
                 || coalesce(' · '||(v.payload->>'utm_campaign'),''),
        'createdAt', now()))
  on conflict (org_id, client_id) do update set updated_at=now()
  returning id into v_job;
  update public.crm_inbox set status='converted', job_id=v_job,
    assigned_to=coalesce(assigned_to, auth.uid()) where id=p_inbox;
  return v_job;
end $$;

create or replace function public.crm_dismiss_inbox(p_inbox uuid) returns void
language plpgsql security definer set search_path=public as $$
declare v_org uuid; v_assigned uuid;
begin
  select org_id, assigned_to into v_org, v_assigned from public.crm_inbox where id=p_inbox;
  if v_org is null then raise exception 'lead not found'; end if;
  if not (public.crm_is_admin(v_org) or v_assigned = auth.uid()) then
    raise exception 'this lead is not assigned to you'; end if;
  update public.crm_inbox set status='dismissed' where id=p_inbox and status <> 'converted';
end $$;

-- ---------- master extras: settings + dashboard ----------
create or replace function public.crm_update_org_settings(p_org uuid, p_settings jsonb,
  p_name text default null) returns void
language plpgsql security definer set search_path=public as $$
begin
  if not public.crm_is_master(p_org) then raise exception 'master only: pricing settings'; end if;
  update public.crm_orgs
     set settings = coalesce(p_settings,'{}'::jsonb),
         name = coalesce(nullif(trim(p_name),''), name)
   where id=p_org;
  perform public.crm_log(p_org, null, null, 'settings_changed', coalesce(p_settings,'{}'::jsonb));
end $$;

create or replace function public.crm_dashboard(p_org uuid) returns jsonb
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.crm_is_admin(p_org) then
    raise exception 'overview is master/manager only'; end if;
  return jsonb_build_object(
    'pipeline_value', coalesce((select sum(estimate) from public.crm_jobs
      where org_id=p_org and stage not in ('Collected','Lost')),0),
    'collected_value', coalesce((select sum(estimate) from public.crm_jobs
      where org_id=p_org and stage='Collected'),0),
    'open_jobs', (select count(*) from public.crm_jobs
      where org_id=p_org and stage not in ('Collected','Lost')),
    'unassigned_leads', (select count(*) from public.crm_inbox
      where org_id=p_org and status='new' and assigned_to is null),
    'overdue_followups', (select count(*) from public.crm_jobs
      where org_id=p_org and follow_up < current_date
        and stage not in ('Collected','Lost')),
    'by_stage', coalesce((select jsonb_agg(jsonb_build_object(
        'stage',stage,'jobs',n,'value',v) order by stage)
      from (select stage, count(*) n, coalesce(sum(estimate),0) v
              from public.crm_jobs where org_id=p_org group by stage) s),'[]'::jsonb),
    'by_source', coalesce((select jsonb_agg(jsonb_build_object(
        'source',source,'jobs',n) order by n desc)
      from (select coalesce(source,'Unknown') source, count(*) n
              from public.crm_jobs where org_id=p_org group by 1) s),'[]'::jsonb),
    'by_rep', coalesce((select jsonb_agg(jsonb_build_object(
        'user_id',m.user_id,'email',m.email,'member_role',m.role,
        'jobs',count(j.id),
        'open_jobs',count(j.id) filter (where j.stage not in ('Collected','Lost')),
        'pipeline',coalesce(sum(j.estimate) filter (where j.stage not in ('Collected','Lost')),0),
        'collected',count(j.id) filter (where j.stage='Collected'),
        'lost',count(j.id) filter (where j.stage='Lost'),
        'close_rate', case when count(j.id) filter (where j.stage in ('Collected','Lost'))>0
          then round(100.0*count(j.id) filter (where j.stage='Collected')
                     /count(j.id) filter (where j.stage in ('Collected','Lost'))) end,
        'overdue',count(j.id) filter (where j.follow_up < current_date
                     and j.stage not in ('Collected','Lost')))
        order by count(j.id) desc)
      from public.crm_members m
      left join public.crm_jobs j on j.org_id=p_org and j.assigned_to=m.user_id
     where m.org_id=p_org group by m.user_id, m.email, m.role),'[]'::jsonb));
end $$;

create or replace function public.crm_mark_notifications_read(p_org uuid) returns int
language plpgsql security definer set search_path=public as $$
declare v_n int;
begin
  update public.crm_notifications set is_read=true
   where user_id=auth.uid() and (p_org is null or org_id=p_org) and not is_read;
  get diagnostics v_n = row_count; return v_n;
end $$;

-- ---------- function grants ----------
revoke all on function public.crm_accept_invites(), public.crm_bootstrap(), public.crm_me(),
  public.crm_invite_member(uuid,text,text), public.crm_revoke_invite(uuid),
  public.crm_set_member_role(uuid,uuid,text), public.crm_remove_member(uuid,uuid),
  public.crm_assign_inbox(uuid,uuid,boolean), public.crm_claim_inbox(uuid),
  public.crm_assign_job(uuid,uuid,boolean), public.crm_convert_inbox(uuid),
  public.crm_dismiss_inbox(uuid), public.crm_update_org_settings(uuid,jsonb,text),
  public.crm_dashboard(uuid), public.crm_mark_notifications_read(uuid),
  public.crm_log(uuid,uuid,uuid,text,jsonb),
  public.crm_notify(uuid,uuid,text,text,text,uuid,uuid) from anon, public;
grant execute on function public.crm_bootstrap(), public.crm_me(),
  public.crm_invite_member(uuid,text,text), public.crm_revoke_invite(uuid),
  public.crm_set_member_role(uuid,uuid,text), public.crm_remove_member(uuid,uuid),
  public.crm_assign_inbox(uuid,uuid,boolean), public.crm_claim_inbox(uuid),
  public.crm_assign_job(uuid,uuid,boolean), public.crm_convert_inbox(uuid),
  public.crm_dismiss_inbox(uuid), public.crm_update_org_settings(uuid,jsonb,text),
  public.crm_dashboard(uuid), public.crm_mark_notifications_read(uuid)
  to authenticated;
-- crm_accept_invites / crm_log / crm_notify stay internal (definer callers only)

-- Verify after running (expect: policies listed, anon has no grants):
-- select tablename, policyname, cmd from pg_policies where tablename like 'crm_%' order by 1,2;

-- ===== canvass (was crm-canvass.sql) =====
-- ApproveMyRoof CRM canvass / door-knocking module (Brian spec Dec 26, 2026)
-- ADDITIVE: run AFTER crm-backend.sql (v1) AND crm-roles-v2.sql in the
-- Supabase SQL editor, project rygksnckojqeponmewax. Idempotent / re-runnable.
--
-- Model:
--   crm_territories   drawn polygon (GeoJSON Polygon) + assigned rep + target doors
--   crm_canvass_pins  one knocked door: disposition, optional GPS, notes, photo,
--                     optional link to the CRM job it became
-- Role rules (enforced by RLS, not just the UI):
--   master (owner) / manager (admin): every territory + pin in the org,
--     draw/assign territories, see the live per-rep board.
--   member (sales): ONLY territories assigned to them and ONLY their own pins;
--     cannot reassign a pin to another rep, cannot draw/edit territories.
--   anon: no access at all (revoked).
-- GPS is opt-in tap-only in the client; this schema only stores lat/lng when
-- the rep chose to attach it. Nothing here tracks location in the background.

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists public.crm_territories(
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.crm_orgs(id) on delete cascade,
  name text not null,
  -- GeoJSON Polygon: {"type":"Polygon","coordinates":[[[lng,lat],...]]}
  polygon jsonb not null check (polygon->>'type' = 'Polygon'
                                and jsonb_typeof(polygon->'coordinates') = 'array'),
  assigned_to uuid,                      -- rep who owns this turf (null = unassigned)
  target_doors int not null default 0 check (target_doors >= 0),
  color text not null default '#175cd3',
  archived boolean not null default false,
  created_by uuid,
  created_at timestamptz default now(),
  updated_at timestamptz default now());
create index if not exists crm_territories_org_idx
  on public.crm_territories(org_id, assigned_to) where not archived;

create table if not exists public.crm_canvass_pins(
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.crm_orgs(id) on delete cascade,
  territory_id uuid references public.crm_territories(id) on delete set null,
  rep_id uuid not null,                  -- who knocked (auth user id)
  disposition text not null default 'not_home' check (disposition in
    ('not_home','talked','lead','appointment','sold','not_interested','do_not_knock')),
  lat double precision check (lat is null or (lat >= -90  and lat <= 90)),
  lng double precision check (lng is null or (lng >= -180 and lng <= 180)),
  address text,
  homeowner_name text,
  phone text,
  notes text,
  photo_url text,
  job_id uuid references public.crm_jobs(id) on delete set null,
  client_id text,                        -- device-generated id for offline dedupe
  knocked_at timestamptz not null default now(),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(org_id, client_id));
create index if not exists crm_canvass_pins_org_rep_idx
  on public.crm_canvass_pins(org_id, rep_id, knocked_at desc);
create index if not exists crm_canvass_pins_territory_idx
  on public.crm_canvass_pins(territory_id, disposition);
create index if not exists crm_canvass_pins_job_idx
  on public.crm_canvass_pins(job_id) where job_id is not null;

-- ---------- updated_at ----------
create or replace function public.crm_canvass_touch() returns trigger
language plpgsql set search_path=public as $$
begin NEW.updated_at := now(); return NEW; end $$;
drop trigger if exists crm_territories_touch on public.crm_territories;
create trigger crm_territories_touch before update on public.crm_territories
  for each row execute function public.crm_canvass_touch();
drop trigger if exists crm_canvass_pins_touch on public.crm_canvass_pins;
create trigger crm_canvass_pins_touch before update on public.crm_canvass_pins
  for each row execute function public.crm_canvass_touch();

-- ---------- RLS ----------
alter table public.crm_territories  enable row level security;
alter table public.crm_canvass_pins enable row level security;
revoke all on public.crm_territories, public.crm_canvass_pins from anon;
grant select, insert, update, delete
  on public.crm_territories, public.crm_canvass_pins to authenticated;

-- territories: master/manager all org + draw/assign/edit; member sees only own turf
drop policy if exists crm_territories_select on public.crm_territories;
create policy crm_territories_select on public.crm_territories for select to authenticated
  using (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and assigned_to = auth.uid()));
drop policy if exists crm_territories_admin_write on public.crm_territories;
create policy crm_territories_admin_write on public.crm_territories for all to authenticated
  using (public.crm_is_admin(org_id)) with check (public.crm_is_admin(org_id));

-- pins: master/manager all org; member only own pins, insert only as self,
-- update pins rep_id to self (no handing a pin to another rep);
-- delete = master, or the rep who knocked it.
drop policy if exists crm_canvass_pins_select on public.crm_canvass_pins;
create policy crm_canvass_pins_select on public.crm_canvass_pins for select to authenticated
  using (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and rep_id = auth.uid()));
drop policy if exists crm_canvass_pins_insert on public.crm_canvass_pins;
create policy crm_canvass_pins_insert on public.crm_canvass_pins for insert to authenticated
  with check (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and rep_id = auth.uid()));
drop policy if exists crm_canvass_pins_update on public.crm_canvass_pins;
create policy crm_canvass_pins_update on public.crm_canvass_pins for update to authenticated
  using (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and rep_id = auth.uid()))
  with check (public.crm_is_admin(org_id)
         or (public.crm_is_member(org_id) and rep_id = auth.uid()));
drop policy if exists crm_canvass_pins_delete on public.crm_canvass_pins;
create policy crm_canvass_pins_delete on public.crm_canvass_pins for delete to authenticated
  using (public.crm_is_master(org_id)
         or (public.crm_is_member(org_id) and rep_id = auth.uid()));

-- ---------- pin -> lead -> CRM job (assigned to the rep who knocked) ----------
-- Idempotent: converting an already-converted pin returns its job.
create or replace function public.crm_canvass_convert_pin(p_pin uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_pin public.crm_canvass_pins%rowtype; v_job uuid; v_stage text;
begin
  select * into v_pin from public.crm_canvass_pins where id = p_pin;
  if not found then raise exception 'pin not found'; end if;
  if not (public.crm_is_admin(v_pin.org_id) or v_pin.rep_id = auth.uid()) then
    raise exception 'not your pin'; end if;
  if v_pin.job_id is not null then return v_pin.job_id; end if;
  if v_pin.disposition in ('do_not_knock','not_interested') then
    raise exception 'a % door cannot become a lead', v_pin.disposition; end if;
  v_stage := case v_pin.disposition
               when 'appointment' then 'Inspection'
               when 'sold'        then 'Approved'
               else 'New Lead' end;
  insert into public.crm_jobs(org_id, created_by, client_id, name, stage, source,
                              assigned_to, assigned_by, assigned_at, data)
  values (v_pin.org_id, auth.uid(), 'canvass-' || v_pin.id::text,
          coalesce(nullif(trim(v_pin.homeowner_name),''),
                   nullif(trim(v_pin.address),''), 'Door knock lead'),
          v_stage, 'Door knock', v_pin.rep_id, auth.uid(), now(),
          jsonb_build_object('source','Door knock','canvass_pin_id',v_pin.id,
            'address',v_pin.address,'phone',v_pin.phone,'notes',v_pin.notes,
            'photo_url',v_pin.photo_url,'lat',v_pin.lat,'lng',v_pin.lng,
            'disposition',v_pin.disposition))
  on conflict (org_id, client_id) do update set updated_at = now()
  returning id into v_job;
  update public.crm_canvass_pins
     set job_id = v_job,
         disposition = case when disposition in ('not_home','talked')
                            then 'lead' else disposition end
   where id = p_pin;
  if to_regclass('public.crm_activity') is not null then
    insert into public.crm_activity(org_id, job_id, actor, actor_email, action, detail)
    values (v_pin.org_id, v_job, auth.uid(),
            lower(coalesce(auth.jwt()->>'email','')), 'canvass_convert',
            jsonb_build_object('pin_id',v_pin.id,'disposition',v_pin.disposition,
                               'rep_id',v_pin.rep_id));
  end if;
  if to_regclass('public.crm_notifications') is not null
     and v_pin.rep_id is distinct from auth.uid() then
    insert into public.crm_notifications(org_id, user_id, kind, title, body, job_id)
    values (v_pin.org_id, v_pin.rep_id, 'assignment',
            'Door-knock lead assigned to you',
            coalesce(v_pin.address,'A canvass pin') || ' is now a CRM job.', v_job);
  end if;
  return v_job;
end $$;

-- ---------- live board: per-rep today + week, territory coverage ----------
-- Master/manager: every rep in the org. Member: only their own row and only
-- territories assigned to them (enforced here, not just hidden in the UI).
-- contacts = talked+lead+appointment+sold. sales $ = estimate on sold pins' jobs.
create or replace function public.crm_canvass_board(p_org uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_admin boolean := public.crm_is_admin(p_org);
begin
  if not public.crm_is_member(p_org) then raise exception 'not a member of this org'; end if;
  return jsonb_build_object(
    'scope', case when v_admin then 'org' else 'self' end,
    'reps', coalesce((
      select jsonb_agg(row order by (row->>'week_knocks')::int desc)
      from (
        select jsonb_build_object(
          'user_id', m.user_id, 'email', m.email, 'member_role', m.role,
          'today_knocks',   count(p.id) filter (where p.knocked_at::date = current_date),
          'today_contacts', count(p.id) filter (where p.knocked_at::date = current_date
              and p.disposition in ('talked','lead','appointment','sold')),
          'today_leads',    count(p.id) filter (where p.knocked_at::date = current_date
              and p.disposition in ('lead','appointment','sold')),
          'today_appts',    count(p.id) filter (where p.knocked_at::date = current_date
              and p.disposition = 'appointment'),
          'today_sales',    count(p.id) filter (where p.knocked_at::date = current_date
              and p.disposition = 'sold'),
          'week_knocks',    count(p.id) filter (where p.knocked_at >= now() - interval '7 days'),
          'week_contacts',  count(p.id) filter (where p.knocked_at >= now() - interval '7 days'
              and p.disposition in ('talked','lead','appointment','sold')),
          'week_leads',     count(p.id) filter (where p.knocked_at >= now() - interval '7 days'
              and p.disposition in ('lead','appointment','sold')),
          'week_appts',     count(p.id) filter (where p.knocked_at >= now() - interval '7 days'
              and p.disposition = 'appointment'),
          'week_sales',     count(p.id) filter (where p.knocked_at >= now() - interval '7 days'
              and p.disposition = 'sold'),
          'week_sales_value', coalesce(sum(j.estimate) filter (
              where p.knocked_at >= now() - interval '7 days'
                and p.disposition = 'sold'),0),
          'total_knocks',   count(p.id),
          'total_sales',    count(p.id) filter (where p.disposition = 'sold'),
          'total_sales_value', coalesce(sum(j.estimate) filter (
              where p.disposition = 'sold'),0)
        ) as row
        from public.crm_members m
        left join public.crm_canvass_pins p
               on p.org_id = p_org and p.rep_id = m.user_id
        left join public.crm_jobs j on j.id = p.job_id
        where m.org_id = p_org and (v_admin or m.user_id = auth.uid())
        group by m.user_id, m.email, m.role
      ) s), '[]'::jsonb),
    'territories', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', t.id, 'name', t.name, 'assigned_to', t.assigned_to,
          'target_doors', t.target_doors, 'color', t.color,
          'knocked', count(p.id),
          'coverage_pct', case when t.target_doors > 0
              then round(100.0 * count(p.id) / t.target_doors) end,
          'leads', count(p.id) filter (where p.disposition in ('lead','appointment','sold')),
          'sales', count(p.id) filter (where p.disposition = 'sold'))
        order by t.created_at)
      from public.crm_territories t
      left join public.crm_canvass_pins p on p.territory_id = t.id
      where t.org_id = p_org and not t.archived
        and (v_admin or t.assigned_to = auth.uid())
      group by t.id, t.name, t.assigned_to, t.target_doors, t.color, t.created_at
    ), '[]'::jsonb));
end $$;

revoke all on function public.crm_canvass_convert_pin(uuid),
                       public.crm_canvass_board(uuid),
                       public.crm_canvass_touch() from anon, public;
grant execute on function public.crm_canvass_convert_pin(uuid),
                          public.crm_canvass_board(uuid) to authenticated;

-- verify (counts only; existing data preserved)
select (select count(*) from public.crm_inbox) as inbox_rows,
       (select count(*) from public.crm_jobs) as job_rows,
       (select count(*) from public.crm_members) as member_rows,
       to_regclass('public.crm_territories') is not null as canvass_ready;
commit;
