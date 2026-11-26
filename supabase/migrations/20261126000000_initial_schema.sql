-- INDIGO 2.0: esquema inicial.
--
-- Seguridad: RLS activo en todas las tablas y sin GRANT para `anon`. El navegador nunca lee ni
-- escribe tablas directamente: lo público pasa por el servidor de Astro (service_role) y el panel
-- admin usa usuarios de Supabase Auth cuyo correo está en `admins`.

create extension if not exists pgcrypto;

create type public.quote_status as enum ('new', 'reviewing', 'accepted', 'discarded');
create type public.project_phase as enum (
  'quote_received', 'proposal', 'design', 'development', 'qa', 'documentation', 'delivered'
);
create type public.phase_state as enum ('pending', 'active', 'done');
create type public.item_kind as enum ('file', 'link');
create type public.app_locale as enum ('es', 'en');

create table public.admins (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

create table public.team_members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role_es text not null,
  role_en text not null,
  focus_es text not null default '',
  focus_en text not null default '',
  email text,
  photo_path text,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  status public.quote_status not null default 'new',
  locale public.app_locale not null,
  project_types text[] not null check (cardinality(project_types) > 0),
  stage text not null default '',
  problem text not null check (char_length(problem) between 1 and 5000),
  timeline text not null default '',
  budget text not null default '',
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (position('@' in email) > 1),
  company text not null default '',
  phone text not null default '',
  admin_notes text not null default '',
  created_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid unique references public.quotes (id) on delete set null,
  -- Solo el hash del código de seguimiento; el código en claro nunca se guarda.
  code_hash text not null unique,
  name text not null,
  current_phase public.project_phase not null default 'quote_received',
  progress smallint not null default 0 check (progress between 0 and 100),
  contact_id uuid references public.team_members (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.project_phases (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  phase public.project_phase not null,
  state public.phase_state not null default 'pending',
  starts_on date,
  ends_on date,
  unique (project_id, phase)
);

create table public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  body_es text not null,
  body_en text not null default '',
  author_id uuid references public.team_members (id) on delete set null,
  published_at timestamptz not null default now()
);

create table public.project_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  kind public.item_kind not null,
  title text not null,
  url text,
  storage_path text,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  check ((kind = 'link' and url is not null) or (kind = 'file' and storage_path is not null))
);

create index quotes_created_idx on public.quotes (created_at desc);
create index project_updates_project_idx on public.project_updates (project_id, published_at desc);
create index project_items_project_idx on public.project_items (project_id, position);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger projects_touch before update on public.projects
for each row execute function public.touch_updated_at();

-- ¿El usuario autenticado es admin? (su correo está en `admins`)
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.admins a where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

do $$
declare t text;
begin
  foreach t in array array[
    'admins', 'team_members', 'quotes', 'projects', 'project_phases', 'project_updates', 'project_items'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    if t <> 'admins' then
      execute format('grant select, insert, update, delete on public.%I to authenticated', t);
      execute format(
        'create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
        t || '_admin_all', t
      );
    end if;
  end loop;
end;
$$;

-- Bucket privado para entregables (máximo 50 MB por archivo).
insert into storage.buckets (id, name, public, file_size_limit)
values ('project-files', 'project-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;
