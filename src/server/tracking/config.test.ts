import { describe, expect, it } from 'vitest';
import { trackDepsFromEnv } from './config';
import { demoCode } from '../dev/memoryDb';

describe('trackDepsFromEnv', () => {
  it('en producción exige Supabase y la clave de los códigos', () => {
    expect(trackDepsFromEnv({ SUPABASE_URL: 'u' }, { production: true })).toEqual({
      ok: false,
      missing: ['SUPABASE_SERVICE_ROLE_KEY', 'CODE_HASH_SECRET'],
    });
  });

  it('en producción con claves usa dos límites (corto y largo)', () => {
    const result = trackDepsFromEnv(
      {
        SUPABASE_URL: 'https://x.supabase.co',
        SUPABASE_SERVICE_ROLE_KEY: 's',
        CODE_HASH_SECRET: 'c',
      },
      { production: true },
    );
    expect(result.ok && result.deps.limiters).toHaveLength(2);
  });

  it('en desarrollo encuentra el proyecto de demostración', async () => {
    const result = trackDepsFromEnv({}, { production: false });
    if (!result.ok) throw new Error('debería armarse');
    const view = await result.deps.reader.find(result.deps.hashCode(demoCode), 'es');
    expect(view?.name).toBe('Norte Viajes');
  });
});
