// Arma los servicios del cotizador desde las variables de entorno. En producción exige las claves
// (mejor un error claro que cotizaciones perdidas); en desarrollo y e2e usa dobles en memoria.
import { createClient } from '@supabase/supabase-js';
import { createMemoryQuoteStore, createMemoryRateLimiter } from './doubles';
import { createHasher } from './hash';
import type { HumanCheck, Mailer } from './ports';
import { createResendMailer } from './resend';
import type { QuoteDeps } from './submitQuote';
import { createSupabaseQuoteStore, createSupabaseRateLimiter } from './supabase';
import { createTurnstileCheck } from './turnstile';

type Env = Record<string, string | undefined>;

const required = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'CODE_HASH_SECRET',
  'RESEND_API_KEY',
  'QUOTE_FROM_EMAIL',
  'QUOTE_NOTIFY_EMAIL',
] as const;

/** Envíos por IP y hora. */
export const quoteRateLimit = { max: 5, windowSeconds: 60 * 60 };

const anyone: HumanCheck = { verify: async () => true };

const logMailer: Mailer = {
  async send(email) {
    console.info(`[correo de prueba] Para: ${email.to} · ${email.subject}\n${email.text}`);
  },
};

// Un solo almacén por proceso para que `astro dev` recuerde lo enviado mientras corre (y el
// seguimiento en desarrollo encuentre esos proyectos).
let devStore: ReturnType<typeof createMemoryQuoteStore> | undefined;
export const getDevQuoteStore = () => (devStore ??= createMemoryQuoteStore());

export const devHashSecret = 'solo-desarrollo';

export function quoteDepsFromEnv(
  env: Env,
  { production, siteUrl }: { production: boolean; siteUrl: string },
): { ok: true; deps: QuoteDeps } | { ok: false; missing: string[] } {
  const humanCheck = env.TURNSTILE_SECRET_KEY
    ? createTurnstileCheck({ secret: env.TURNSTILE_SECRET_KEY })
    : anyone;

  if (production) {
    const missing = required.filter((name) => !env[name]);
    if (missing.length) return { ok: false, missing };
    const supabase = createClient(env.SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const hash = createHasher(env.CODE_HASH_SECRET!);
    return {
      ok: true,
      deps: {
        store: createSupabaseQuoteStore(supabase),
        limiter: createSupabaseRateLimiter(supabase, quoteRateLimit),
        mailer: createResendMailer({ apiKey: env.RESEND_API_KEY!, from: env.QUOTE_FROM_EMAIL! }),
        humanCheck,
        hashCode: hash,
        hashIp: (ip) => hash(`ip:${ip}`),
        notifyTo: env.QUOTE_NOTIFY_EMAIL!,
        siteUrl,
      },
    };
  }

  const hash = createHasher(env.CODE_HASH_SECRET ?? devHashSecret);
  return {
    ok: true,
    deps: {
      store: getDevQuoteStore(),
      limiter: createMemoryRateLimiter(100),
      mailer: logMailer,
      humanCheck,
      hashCode: hash,
      hashIp: (ip) => hash(`ip:${ip}`),
      notifyTo: env.QUOTE_NOTIFY_EMAIL ?? 'equipo@localhost',
      siteUrl,
    },
  };
}
