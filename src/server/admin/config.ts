// Servicios del panel para una petición: sesión (atada a sus cookies), repositorio y lo necesario
// para regenerar códigos. Producción exige Supabase y Resend; desarrollo usa la base en memoria.
import { createServerClient, parseCookieHeader } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';
import { devHash, getDevDb } from '../dev';
import { logMailer } from '../quotes/config';
import { createHasher } from '../quotes/hash';
import { createResendMailer } from '../quotes/resend';
import { createDevAuth, createSupabaseAuth, type CookieJar } from './auth';
import type { AdminAuth, AdminRepo } from './ports';
import type { RegenerateDeps } from './regenerateCode';
import { createSupabaseAdminRepo } from './supabase';

type Env = Record<string, string | undefined>;

export interface AdminServices {
  auth: AdminAuth;
  repo: AdminRepo;
  regenerate: RegenerateDeps;
}

const required = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'CODE_HASH_SECRET',
  'RESEND_API_KEY',
  'QUOTE_FROM_EMAIL',
] as const;

const cookieOptions = { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: true };

export function adminServices(
  { cookies, request }: { cookies: AstroCookies; request: Request },
  env: Env,
  { production, siteUrl }: { production: boolean; siteUrl: string },
): { ok: true; services: AdminServices } | { ok: false; missing: string[] } {
  if (production) {
    const missing = required.filter((name) => !env[name]);
    if (missing.length) return { ok: false, missing };

    const service = createClient(env.SUPABASE_URL!, env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const user = createServerClient(env.SUPABASE_URL!, env.SUPABASE_ANON_KEY!, {
      cookies: {
        getAll: () =>
          parseCookieHeader(request.headers.get('cookie') ?? '').map(({ name, value }) => ({
            name,
            value: value ?? '',
          })),
        setAll: (list) =>
          list.forEach(({ name, value, options }) => cookies.set(name, value, options)),
      },
    });
    const isAdmin = async (email: string) => {
      const { data } = await service
        .from('admins')
        .select('email')
        .eq('email', email)
        .maybeSingle();
      return !!data;
    };
    const repo = createSupabaseAdminRepo(service);
    return {
      ok: true,
      services: {
        auth: createSupabaseAuth(user, isAdmin),
        repo,
        regenerate: {
          repo,
          mailer: createResendMailer({ apiKey: env.RESEND_API_KEY!, from: env.QUOTE_FROM_EMAIL! }),
          hashCode: createHasher(env.CODE_HASH_SECRET!),
          siteUrl,
        },
      },
    };
  }

  const jar: CookieJar = {
    get: (name) => cookies.get(name)?.value,
    set: (name, value) => cookies.set(name, value, { ...cookieOptions, secure: false }),
    delete: (name) => cookies.delete(name, { path: '/' }),
  };
  const admins = (env.ADMIN_DEV_EMAILS ?? 'admin@indigo.test')
    .split(',')
    .map((e) => e.trim().toLowerCase());
  const repo = getDevDb();
  return {
    ok: true,
    services: {
      auth: createDevAuth(jar, admins),
      repo,
      regenerate: { repo, mailer: logMailer, hashCode: devHash, siteUrl },
    },
  };
}
