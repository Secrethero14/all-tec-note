-- Run this once in Supabase Dashboard -> SQL Editor

create table if not exists public.resources (
  id text primary key default gen_random_uuid()::text,
  kind text not null,
  dept text not null,
  level_term text not null,
  subject text not null,
  targets jsonb not null default '[]'::jsonb,
  title text not null,
  source_type text not null,
  link text not null check (link ~* '^https?://'),
  campus text,
  session text,
  ct_number text,
  note_scope text,
  solve_format text,
  solved_up_to text,
  author_name text,
  student_id text,
  author_campus text,
  uploader text not null default 'Student',
  file_unique_id text,
  file_size bigint,
  status text not null default 'pending' check (status in ('pending', 'approved')),
  views integer not null default 0,
  stars integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_resources_status_kind on public.resources (status, kind);
create index if not exists idx_resources_subject on public.resources (subject);
create unique index if not exists idx_resources_unique_link on public.resources (lower(link));

create table if not exists public.campus_sessions (
  campus_id text primary key,
  campus_name text not null,
  sessions jsonb not null default '[]'::jsonb,
  is_new boolean not null default false,
  sort_order integer not null default 0
);

insert into public.campus_sessions (campus_id, campus_name, sessions, is_new, sort_order) values
  ('PTEC', 'PTEC', '["21-22","22-23","23-24","24-25","25-26"]'::jsonb, false, 1),
  ('CTEC', 'CTEC', '["21-22","22-23","23-24","24-25","25-26"]'::jsonb, false, 2),
  ('TECN', 'TECN', '["21-22","22-23","23-24","24-25","25-26"]'::jsonb, false, 3),
  ('BTEC', 'BTEC', '["21-22","22-23","23-24","24-25","25-26"]'::jsonb, false, 4),
  ('TEC_JHENAIDAH', 'TEC, JHENAIDAH', '["21-22","22-23","23-24","24-25","25-26"]'::jsonb, false, 5),
  ('RTEC', 'RTEC', '["21-22","22-23","23-24","24-25","25-26"]'::jsonb, false, 6),
  ('GTEC', 'GTEC', '["21-22","22-23","23-24","24-25","25-26"]'::jsonb, false, 7),
  ('TEC_JAMALPUR', 'TEC, JAMALPUR', '["21-22","22-23","23-24","24-25","25-26"]'::jsonb, false, 8),
  ('STEC', 'STEC', '["24-25","25-26"]'::jsonb, true, 9),
  ('MTEC', 'MTEC', '["24-25","25-26"]'::jsonb, true, 10)
on conflict (campus_id) do nothing;

create table if not exists public.contributors (
  campus text not null,
  student_id text not null,
  name text not null,
  session text,
  level_term text,
  updated_at timestamptz not null default now(),
  primary key (campus, student_id)
);

alter table public.contributors enable row level security;

drop policy if exists "Public read contributors" on public.contributors;
create policy "Public read contributors"
  on public.contributors for select
  using (true);

drop policy if exists "Public upsert contributors" on public.contributors;
create policy "Public insert contributors"
  on public.contributors for insert
  with check (true);

create table if not exists public.site_stats (
  id text primary key,
  visitors bigint not null default 0
);

insert into public.site_stats (id, visitors) values ('global', 0)
on conflict (id) do nothing;

create table if not exists public.admin_users (
  email text primary key,
  added_by text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.resources enable row level security;
alter table public.campus_sessions enable row level security;
alter table public.site_stats enable row level security;
alter table public.admin_users enable row level security;

-- Public read of approved resources only
drop policy if exists "Public read approved resources" on public.resources;
create policy "Public read approved resources"
  on public.resources for select
  using (status = 'approved');

-- Public can submit ONLY pending resources
drop policy if exists "Public insert pending resources" on public.resources;
create policy "Public insert pending resources"
  on public.resources for insert
  with check (status = 'pending');

-- Public read campus_sessions and site_stats
drop policy if exists "Public read campus sessions" on public.campus_sessions;
create policy "Public read campus sessions"
  on public.campus_sessions for select
  using (true);

drop policy if exists "Public read site stats" on public.site_stats;
create policy "Public read site stats"
  on public.site_stats for select
  using (true);

-- Safe atomic counters callable by public (security definer)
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

-- Explicit API role grants (essential if "Grant API access to new tables automatically" was unchecked)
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
