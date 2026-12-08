import { describe, expect, it } from 'vitest';
import { quoteDepsFromEnv } from './config';

const full = {
  SUPABASE_URL: 'https://x.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service',
  CODE_HASH_SECRET: 'secret',
  RESEND_API_KEY: 're_1',
  QUOTE_FROM_EMAIL: 'INDIGO <hola@x.co>',
  QUOTE_NOTIFY_EMAIL: 'equipo@x.co',
  TURNSTILE_SECRET_KEY: 'ts',
};

describe('quoteDepsFromEnv', () => {
  it('en producción con todas las claves arma los servicios reales', () => {
    const result = quoteDepsFromEnv(full, { production: true, siteUrl: 'https://s.co' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.deps.notifyTo).toBe('equipo@x.co');
      expect(result.deps.siteUrl).toBe('https://s.co');
      expect(result.deps.hashCode('IND-0000-0000')).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('en producción dice qué claves faltan en vez de perder cotizaciones', () => {
    const result = quoteDepsFromEnv(
      { SUPABASE_URL: 'u', TURNSTILE_SECRET_KEY: 'ts' },
      { production: true, siteUrl: 'https://s.co' },
    );
    expect(result).toEqual({
      ok: false,
      missing: [
        'SUPABASE_SERVICE_ROLE_KEY',
        'CODE_HASH_SECRET',
        'RESEND_API_KEY',
        'QUOTE_FROM_EMAIL',
        'QUOTE_NOTIFY_EMAIL',
      ],
    });
  });

  it('Turnstile es opcional: sin su clave solo quedan el honeypot y el límite por IP', async () => {
    const rest: Record<string, string | undefined> = { ...full, TURNSTILE_SECRET_KEY: undefined };
    const result = quoteDepsFromEnv(rest, { production: true, siteUrl: 'https://s.co' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(await result.deps.humanCheck.verify(undefined, undefined)).toBe(true);
  });

  it('en desarrollo sin claves usa dobles en memoria', async () => {
    const result = quoteDepsFromEnv({}, { production: false, siteUrl: 'http://localhost:4321' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(await result.deps.humanCheck.verify(undefined, undefined)).toBe(true);
      await expect(
        result.deps.store.create(
          {
            locale: 'es',
            projectTypes: ['web'],
            stage: 'idea',
            problem: 'x'.repeat(30),
            timeline: 'asap',
            budget: 'b1',
            name: 'A',
            email: 'a@b.co',
            company: '',
            phone: '',
            privacy: true,
          },
          'h',
        ),
      ).resolves.toMatchObject({ quoteId: expect.any(String) });
    }
  });
});
