import { describe, expect, it, vi } from 'vitest';
import type { Quote } from '../../lib/quote/schema';
import { CodeTakenError } from './ports';
import { createSupabaseQuoteStore, createSupabaseRateLimiter, type RpcClient } from './supabase';

const quote: Quote = {
  locale: 'en',
  projectTypes: ['web', 'ai'],
  stage: 'idea',
  problem: 'A real problem that needs solving',
  timeline: 'asap',
  budget: 'b1',
  name: 'Ana',
  email: 'ana@b.co',
  company: 'Acme',
  phone: '',
  privacy: true,
};

const client = (result: { data: unknown; error: unknown }) => {
  const rpc = vi.fn(async () => result);
  return { rpc, client: { rpc } as unknown as RpcClient };
};

describe('createSupabaseQuoteStore', () => {
  it('crea cotización y proyecto en una sola llamada con el hash', async () => {
    const { rpc, client: c } = client({
      data: [{ quote_id: 'q1', project_id: 'p1' }],
      error: null,
    });
    const saved = await createSupabaseQuoteStore(c).create(quote, 'abc');
    expect(saved).toEqual({ quoteId: 'q1', projectId: 'p1' });
    expect(rpc).toHaveBeenCalledWith('create_quote_with_project', {
      p_quote: {
        locale: 'en',
        project_types: ['web', 'ai'],
        stage: 'idea',
        problem: 'A real problem that needs solving',
        timeline: 'asap',
        budget: 'b1',
        name: 'Ana',
        email: 'ana@b.co',
        company: 'Acme',
        phone: '',
      },
      p_code_hash: 'abc',
      p_project_name: 'Acme',
    });
  });

  it('sin empresa, el proyecto lleva el nombre de la persona', async () => {
    const { rpc, client: c } = client({ data: [{ quote_id: 'q', project_id: 'p' }], error: null });
    await createSupabaseQuoteStore(c).create({ ...quote, company: '' }, 'h');
    expect(rpc.mock.calls[0]).toMatchObject([expect.any(String), { p_project_name: 'Ana' }]);
  });

  it('traduce el hash repetido a CodeTakenError', async () => {
    const { client: c } = client({ data: null, error: { code: '23505', message: 'duplicate' } });
    await expect(createSupabaseQuoteStore(c).create(quote, 'h')).rejects.toBeInstanceOf(
      CodeTakenError,
    );
  });

  it('cualquier otro error sube tal cual', async () => {
    const { client: c } = client({ data: null, error: { code: '500', message: 'boom' } });
    await expect(createSupabaseQuoteStore(c).create(quote, 'h')).rejects.toThrow(/boom/);
  });
});

describe('createSupabaseRateLimiter', () => {
  it('usa la función de la base con el cupo y la ventana', async () => {
    const { rpc, client: c } = client({ data: true, error: null });
    expect(await createSupabaseRateLimiter(c, { max: 5, windowSeconds: 3600 }).take('k')).toBe(
      true,
    );
    expect(rpc).toHaveBeenCalledWith('take_rate_limit', {
      p_bucket: 'k',
      p_max: 5,
      p_window: '3600 seconds',
    });
  });

  it('si la base falla, deja pasar (mejor una cotización de más que perder un cliente)', async () => {
    const { client: c } = client({ data: null, error: { message: 'down' } });
    expect(await createSupabaseRateLimiter(c, { max: 5, windowSeconds: 60 }).take('k')).toBe(true);
  });
});
