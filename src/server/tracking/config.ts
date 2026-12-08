// Servicios del seguimiento según el entorno (misma regla que el cotizador).
import { createClient } from '@supabase/supabase-js';
import { createMemoryRateLimiter } from '../quotes/doubles';
import { devHashSecret, getDevQuoteStore } from '../quotes/config';
import { createHasher } from '../quotes/hash';
import { createSupabaseRateLimiter } from '../quotes/supabase';
import type { TrackDeps } from './lookupProject';
import { createMemoryProjectReader } from './memory';
import { createSupabaseProjectReader } from './supabase';

type Env = Record<string, string | undefined>;

/** Pausa corta (6 intentos por minuto) y larga (30 por hora), por IP. */
export const trackLimits = [
  { max: 6, windowSeconds: 60 },
  { max: 30, windowSeconds: 60 * 60 },
];

const required = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'CODE_HASH_SECRET'] as const;

export function trackDepsFromEnv(
  env: Env,
  { production }: { production: boolean },
): { ok: true; deps: TrackDeps } | { ok: false; missing: string[] } {
  if (production) {
    const missing = required.filter((name) => !env[name]);
    if (missing.length) return { ok: false, missing };
    const db = createClient(env.SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const hash = createHasher(env.CODE_HASH_SECRET!);
    return {
      ok: true,
      deps: {
        reader: createSupabaseProjectReader(db),
        limiters: trackLimits.map((limit) => createSupabaseRateLimiter(db, limit)),
        hashCode: hash,
        hashIp: (ip) => hash(`ip:${ip}`),
      },
    };
  }
  const hash = createHasher(env.CODE_HASH_SECRET ?? devHashSecret);
  return {
    ok: true,
    deps: {
      reader: createMemoryProjectReader(getDevQuoteStore(), hash),
      limiters: devLimiters,
      hashCode: hash,
      hashIp: (ip) => hash(`ip:${ip}`),
    },
  };
}

// En desarrollo, generoso pero presente; uno por proceso para que cuente de verdad.
const devLimiters = [createMemoryRateLimiter(200, 60_000)];
