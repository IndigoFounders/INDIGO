import { createClient } from '@supabase/supabase-js';
import { afterAll, describe, expect, it } from 'vitest';
import {
  createSupabaseQuoteStore,
  createSupabaseRateLimiter,
} from '../../src/server/quotes/supabase';
import { CodeTakenError } from '../../src/server/quotes/ports';
import type { Quote } from '../../src/lib/quote/schema';

// Requiere Supabase local: `npm run db:start` y luego las variables de `supabase status -o env`.
const url = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const anon = createClient(url, process.env.SUPABASE_ANON_KEY ?? '', {
  auth: { persistSession: false },
});
const service = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY ?? '', {
  auth: { persistSession: false },
});

const quote: Quote = {
  locale: 'es',
  projectTypes: ['web', 'system'],
  stage: 'existing',
  problem: 'Prueba de integración del cotizador',
  timeline: 'quarter',
  budget: 'b3',
  name: 'Cliente de integración',
  email: 'integracion@example.com',
  company: '',
  phone: '',
  privacy: true,
};

const created: string[] = [];
const hash = () => `it-${crypto.randomUUID()}`;

afterAll(async () => {
  if (created.length) await service.from('quotes').delete().in('id', created);
  await service.from('projects').delete().like('code_hash', 'it-%');
  await service.from('rate_limit_hits').delete().like('bucket', 'it:%');
});

describe('cotizador contra la base', () => {
  const store = createSupabaseQuoteStore(service);

  it('crea la cotización, su proyecto y las siete fases con la primera activa', async () => {
    const codeHash = hash();
    const { quoteId, projectId } = await store.create(quote, codeHash);
    created.push(quoteId);

    const { data: project } = await service
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single();
    expect(project).toMatchObject({ quote_id: quoteId, code_hash: codeHash, name: quote.name });

    const { data: phases } = await service
      .from('project_phases')
      .select('phase, state')
      .eq('project_id', projectId);
    expect(phases).toHaveLength(7);
    expect(phases!.filter((p) => p.state === 'active')).toEqual([
      { phase: 'quote_received', state: 'active' },
    ]);
  });

  it('un hash repetido falla sin dejar una cotización huérfana', async () => {
    const codeHash = hash();
    const first = await store.create(quote, codeHash);
    created.push(first.quoteId);
    const { count: before } = await service
      .from('quotes')
      .select('*', { count: 'exact', head: true });
    await expect(store.create(quote, codeHash)).rejects.toBeInstanceOf(CodeTakenError);
    const { count: after } = await service
      .from('quotes')
      .select('*', { count: 'exact', head: true });
    expect(after).toBe(before);
  });

  it('el límite de envíos corta al pasar el cupo', async () => {
    const limiter = createSupabaseRateLimiter(service, { max: 2, windowSeconds: 3600 });
    const bucket = `it:${crypto.randomUUID()}`;
    expect(await limiter.take(bucket)).toBe(true);
    expect(await limiter.take(bucket)).toBe(true);
    expect(await limiter.take(bucket)).toBe(false);
  });

  it('el visitante anónimo no puede usar las funciones del servidor', async () => {
    const quoteRpc = await anon.rpc('create_quote_with_project', {
      p_quote: {},
      p_code_hash: 'x',
      p_project_name: 'x',
    });
    expect(quoteRpc.error).not.toBeNull();
    const limitRpc = await anon.rpc('take_rate_limit', {
      p_bucket: 'x',
      p_max: 1,
      p_window: '1 hour',
    });
    expect(limitRpc.error).not.toBeNull();
    const { error } = await anon.from('rate_limit_hits').select('*').limit(1);
    expect(error).not.toBeNull();
  });
});
