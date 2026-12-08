import { createClient } from '@supabase/supabase-js';
import { afterAll, describe, expect, it } from 'vitest';

// Requiere Supabase local: `npm run db:start` y luego las variables de `supabase status -o env`.
const url = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const anonKey = process.env.SUPABASE_ANON_KEY ?? '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

const anon = createClient(url, anonKey, { auth: { persistSession: false } });
const service = createClient(url, serviceKey, { auth: { persistSession: false } });

const tables = [
  'quotes',
  'projects',
  'project_phases',
  'project_updates',
  'project_items',
  'team_members',
  'admins',
  'rate_limit_hits',
] as const;

const created: string[] = [];

afterAll(async () => {
  if (created.length) await service.from('quotes').delete().in('id', created);
});

describe('seguridad de la base (RLS)', () => {
  it.each(tables)('el visitante anónimo no puede leer %s', async (table) => {
    const { error } = await anon.from(table).select('*').limit(1);
    expect(error).not.toBeNull();
  });

  it('el visitante anónimo no puede crear cotizaciones directamente', async () => {
    const { error } = await anon.from('quotes').insert({
      name: 'Intruso',
      email: 'x@example.com',
      project_types: ['web'],
      problem: 'Intento sin pasar por el servidor',
      locale: 'es',
    });
    expect(error).not.toBeNull();
  });

  it('el servidor crea una cotización y su proyecto queda en la fase inicial', async () => {
    const { data: quote, error } = await service
      .from('quotes')
      .insert({
        name: 'Cliente de prueba',
        email: 'cliente@example.com',
        project_types: ['web'],
        problem: 'Necesito un sitio para mi negocio',
        locale: 'es',
      })
      .select()
      .single();
    expect(error).toBeNull();
    created.push(quote!.id);
    expect(quote!.status).toBe('new');

    const { data: project, error: projectError } = await service
      .from('projects')
      .insert({ quote_id: quote!.id, code_hash: `test-${quote!.id}`, name: 'Sitio de prueba' })
      .select()
      .single();
    expect(projectError).toBeNull();
    expect(project!.current_phase).toBe('quote_received');
    expect(project!.progress).toBe(0);
  });

  it('el porcentaje de avance no puede salir de 0 a 100', async () => {
    const { error } = await service
      .from('projects')
      .insert({ code_hash: 'test-progress', name: 'Inválido', progress: 120 });
    expect(error).not.toBeNull();
  });
});
