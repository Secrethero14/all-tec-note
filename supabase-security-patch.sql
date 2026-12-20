-- Security Patch: Run this once in Supabase Dashboard -> SQL Editor

-- 1. Prevent anyone from overwriting existing contributor profiles
drop policy if exists "Public update contributors" on public.contributors;

-- 2. Enforce http/https URLs at database level (blocks javascript: XSS links)
alter table public.resources
  drop constraint if exists chk_resources_http_link;
alter table public.resources
  add constraint chk_resources_http_link
  check (link ~* '^https?://');

-- 3. Harden SECURITY DEFINER functions with explicit search_path
create or replace function public.increment_resource_view(row_id text)
returns void
language sql
security definer
set search_path = public
as $$
  update public.resources
  set views = views + 1
  where id = row_id and status = 'approved';
$$;

create or replace function public.update_resource_star(row_id text, delta integer)
returns void
language sql
security definer
set search_path = public
as $$
  update public.resources
  set stars = greatest(0, stars + case when delta >= 1 then 1 else -1 end)
  where id = row_id and status = 'approved';
$$;

create or replace function public.increment_site_visitors()
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count bigint;
begin
  update public.site_stats
  set visitors = visitors + 1
  where id = 'global'
  returning visitors into new_count;
  return coalesce(new_count, 1);
end;
$$;

-- 4. Ensure API roles have explicit table & RPC permissions
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on
  public.resources,
  public.campus_sessions,
  public.contributors,
  public.site_stats,
  public.admin_users
to service_role;
grant select, insert on public.resources to anon, authenticated;
grant select on public.campus_sessions, public.site_stats to anon, authenticated;
grant select, insert on public.contributors to anon, authenticated;
grant execute on function public.increment_resource_view(text) to anon, authenticated, service_role;
grant execute on function public.update_resource_star(text, integer) to anon, authenticated, service_role;
grant execute on function public.increment_site_visitors() to anon, authenticated, service_role;
