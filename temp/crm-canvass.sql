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
