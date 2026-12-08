-- Fase 4 (cotizador): crear cotización + proyecto en una sola transacción y limitar envíos por IP.
-- Ambas funciones son solo para el servidor (service_role); nadie más puede ejecutarlas.

-- Intentos recientes por clave (p. ej. «quote:<hash de la IP>»). Nunca se guarda la IP en claro.
create table public.rate_limit_hits (
  id bigint generated always as identity primary key,
  bucket text not null,
  created_at timestamptz not null default now()
);

create index rate_limit_hits_bucket_idx on public.rate_limit_hits (bucket, created_at desc);

alter table public.rate_limit_hits enable row level security;
revoke all on public.rate_limit_hits from anon, authenticated;
grant all on public.rate_limit_hits to service_role;

-- Cuenta un intento si la clave no agotó su cupo en la ventana. Devuelve false si lo agotó.
create function public.take_rate_limit(p_bucket text, p_max integer, p_window interval)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  used integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_bucket));
  delete from public.rate_limit_hits where created_at < now() - interval '1 day';
  select count(*) into used
  from public.rate_limit_hits
  where bucket = p_bucket and created_at > now() - p_window;
  if used >= p_max then
    return false;
  end if;
  insert into public.rate_limit_hits (bucket) values (p_bucket);
  return true;
end;
$$;

revoke all on function public.take_rate_limit(text, integer, interval) from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, integer, interval) to service_role;

-- Guarda la cotización, crea su proyecto con el hash del código y siembra las siete fases (la
-- primera activa). Si el hash ya existe, falla con unique_violation y nada queda guardado.
create function public.create_quote_with_project(p_quote jsonb, p_code_hash text, p_project_name text)
returns table (quote_id uuid, project_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  new_quote uuid;
  new_project uuid;
begin
  insert into public.quotes (
    locale, project_types, stage, problem, timeline, budget, name, email, company, phone
  ) values (
    (p_quote ->> 'locale')::public.app_locale,
    array(select jsonb_array_elements_text(p_quote -> 'project_types')),
    coalesce(p_quote ->> 'stage', ''),
    p_quote ->> 'problem',
    coalesce(p_quote ->> 'timeline', ''),
    coalesce(p_quote ->> 'budget', ''),
    p_quote ->> 'name',
    p_quote ->> 'email',
    coalesce(p_quote ->> 'company', ''),
    coalesce(p_quote ->> 'phone', '')
  ) returning id into new_quote;

  insert into public.projects (quote_id, code_hash, name)
  values (new_quote, p_code_hash, p_project_name)
  returning id into new_project;

  insert into public.project_phases (project_id, phase, state)
  select new_project, phase, case when phase = 'quote_received' then 'active' else 'pending' end::public.phase_state
  from unnest(enum_range(null::public.project_phase)) as phase;

  return query select new_quote, new_project;
end;
$$;

revoke all on function public.create_quote_with_project(jsonb, text, text) from public, anon, authenticated;
grant execute on function public.create_quote_with_project(jsonb, text, text) to service_role;
