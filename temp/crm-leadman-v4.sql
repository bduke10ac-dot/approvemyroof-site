-- Lead Man privilege (Dec 26, 2026): manager/master grants a sales member
-- extra privileges without making them manager: see ALL team zones+pins,
-- assign leads/jobs within the team. NO pricing, NO delete, NO seats.
begin;
alter table public.crm_members add column if not exists privileges jsonb not null default '{}'::jsonb;
create or replace function public.crm_is_lead(p_org uuid) returns boolean
language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.crm_members
    where org_id=p_org and user_id=auth.uid()
      and coalesce((privileges->>'lead_man')::boolean,false));
$$;
revoke all on function public.crm_is_lead(uuid) from anon, public;
grant execute on function public.crm_is_lead(uuid) to authenticated;
-- zones + pins: lead sees whole team (select only; draw/edit stays admin)
drop policy if exists crm_territories_select on public.crm_territories;
create policy crm_territories_select on public.crm_territories for select to authenticated
  using (public.crm_is_admin(org_id) or public.crm_is_lead(org_id)
         or (public.crm_is_member(org_id) and assigned_to = auth.uid()));
drop policy if exists crm_canvass_pins_select on public.crm_canvass_pins;
create policy crm_canvass_pins_select on public.crm_canvass_pins for select to authenticated
  using (public.crm_is_admin(org_id) or public.crm_is_lead(org_id)
         or (public.crm_is_member(org_id) and rep_id = auth.uid()));
-- assign within team: lead may update jobs/inbox assignment (not delete:
-- delete policies unchanged = master only; pricing/seats stay admin/master)
drop policy if exists crm_jobs_lead_assign on public.crm_jobs;
create policy crm_jobs_lead_assign on public.crm_jobs for update to authenticated
  using (public.crm_is_lead(org_id)) with check (public.crm_is_lead(org_id));
drop policy if exists crm_inbox_lead_assign on public.crm_inbox;
create policy crm_inbox_lead_assign on public.crm_inbox for update to authenticated
  using (public.crm_is_lead(org_id)) with check (public.crm_is_lead(org_id));
drop policy if exists crm_inbox_lead_select on public.crm_inbox;
create policy crm_inbox_lead_select on public.crm_inbox for select to authenticated
  using (public.crm_is_lead(org_id));
-- only master/manager may change privileges/roles on members
drop policy if exists crm_members_admin_update on public.crm_members;
create policy crm_members_admin_update on public.crm_members for update to authenticated
  using (public.crm_is_admin(org_id)) with check (public.crm_is_admin(org_id));
select 'leadman_ready' as check_name,
  exists(select 1 from information_schema.columns
    where table_schema='public' and table_name='crm_members' and column_name='privileges') as privileges_column;
commit;
