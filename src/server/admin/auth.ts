// Ingreso al panel. En producción, enlace mágico de Supabase Auth solo para correos de la tabla
// `admins`; en desarrollo, un doble que entrega el enlace en pantalla.
import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { AdminAuth } from './ports';

export interface CookieJar {
  get(name: string): string | undefined;
  set(name: string, value: string): void;
  delete(name: string): void;
}

const clean = (email: string) => email.trim().toLowerCase();

// --- Desarrollo -------------------------------------------------------------------------------

const DEV_COOKIE = 'indigo_dev_admin';
const devTokens = new Map<string, string>();
const devSessions = new Map<string, string>();

export function createDevAuth(cookies: CookieJar, admins: string[]): AdminAuth {
  return {
    async requestLink(email, redirectTo) {
      const address = clean(email);
      if (!admins.includes(address)) return {};
      const token = randomUUID();
      devTokens.set(token, address);
      return { devLink: `${redirectTo}?dev_token=${token}` };
    },
    async completeLogin(params) {
      const token = params.get('dev_token') ?? '';
      const email = devTokens.get(token);
      if (!email) return false;
      devTokens.delete(token);
      const session = randomUUID();
      devSessions.set(session, email);
      cookies.set(DEV_COOKIE, session);
      return true;
    },
    async currentAdmin() {
      const email = devSessions.get(cookies.get(DEV_COOKIE) ?? '');
      return email && admins.includes(email) ? email : null;
    },
    async signOut() {
      devSessions.delete(cookies.get(DEV_COOKIE) ?? '');
      cookies.delete(DEV_COOKIE);
    },
  };
}

// --- Supabase ---------------------------------------------------------------------------------

type AuthClient = Pick<SupabaseClient, 'auth'>;

/**
 * @param user cliente de Supabase atado a las cookies de la petición (sesión del admin)
 * @param isAdmin consulta la tabla `admins` (con service_role, en el servidor)
 */
export function createSupabaseAuth(
  user: AuthClient,
  isAdmin: (email: string) => Promise<boolean>,
): AdminAuth {
  return {
    async requestLink(email, redirectTo) {
      const address = clean(email);
      if (!(await isAdmin(address))) return {};
      const { error } = await user.auth.signInWithOtp({
        email: address,
        options: { emailRedirectTo: redirectTo },
      });
      if (error) console.error('No se pudo enviar el enlace de ingreso', error);
      return {};
    },
    async completeLogin(params) {
      const code = params.get('code');
      if (code) return !(await user.auth.exchangeCodeForSession(code)).error;
      const tokenHash = params.get('token_hash');
      const type = params.get('type');
      if (tokenHash && (type === 'magiclink' || type === 'email')) {
        return !(await user.auth.verifyOtp({ token_hash: tokenHash, type })).error;
      }
      return false;
    },
    async currentAdmin() {
      const { data } = await user.auth.getUser();
      const email = data.user?.email ? clean(data.user.email) : null;
      return email && (await isAdmin(email)) ? email : null;
    },
    async signOut() {
      await user.auth.signOut();
    },
  };
}
