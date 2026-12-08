import { describe, expect, it, vi } from 'vitest';
import { createDevAuth, createSupabaseAuth, type CookieJar } from './auth';

const jar = (): CookieJar & { store: Map<string, string> } => {
  const store = new Map<string, string>();
  return {
    store,
    get: (name) => store.get(name),
    set: (name, value) => void store.set(name, value),
    delete: (name) => void store.delete(name),
  };
};

describe('createDevAuth (solo desarrollo)', () => {
  it('un admin de la lista recibe un enlace que abre la sesión', async () => {
    const cookies = jar();
    const auth = createDevAuth(cookies, ['admin@indigo.test']);
    const { devLink } = await auth.requestLink('ADMIN@indigo.test ', 'http://x/es/admin/callback');
    expect(devLink).toMatch(/^http:\/\/x\/es\/admin\/callback\?dev_token=/);
    expect(await auth.currentAdmin()).toBeNull();
    expect(await auth.completeLogin(new URL(devLink!).searchParams)).toBe(true);
    expect(await createDevAuth(cookies, ['admin@indigo.test']).currentAdmin()).toBe(
      'admin@indigo.test',
    );
  });

  it('un correo fuera de la lista no recibe enlace, pero la respuesta no lo delata', async () => {
    const auth = createDevAuth(jar(), ['admin@indigo.test']);
    expect(await auth.requestLink('intruso@x.co', 'http://x/cb')).toEqual({});
  });

  it('un enlace sirve una sola vez y uno inventado no sirve', async () => {
    const cookies = jar();
    const auth = createDevAuth(cookies, ['admin@indigo.test']);
    const { devLink } = await auth.requestLink('admin@indigo.test', 'http://x/cb');
    const params = new URL(devLink!).searchParams;
    expect(await auth.completeLogin(params)).toBe(true);
    expect(await createDevAuth(jar(), ['admin@indigo.test']).completeLogin(params)).toBe(false);
    expect(await auth.completeLogin(new URLSearchParams('dev_token=nope'))).toBe(false);
  });

  it('cerrar sesión la borra', async () => {
    const cookies = jar();
    const auth = createDevAuth(cookies, ['admin@indigo.test']);
    const { devLink } = await auth.requestLink('admin@indigo.test', 'http://x/cb');
    await auth.completeLogin(new URL(devLink!).searchParams);
    await auth.signOut();
    expect(await auth.currentAdmin()).toBeNull();
  });
});

describe('createSupabaseAuth', () => {
  const setup = (opts: { admins: string[]; userEmail?: string | null }) => {
    const signInWithOtp = vi.fn(async () => ({ error: null }));
    const exchangeCodeForSession = vi.fn(async () => ({ error: null }));
    const verifyOtp = vi.fn(async () => ({ error: null }));
    const signOut = vi.fn(async () => ({ error: null }));
    const user = {
      auth: {
        signInWithOtp,
        exchangeCodeForSession,
        verifyOtp,
        signOut,
        getUser: async () => ({
          data: { user: opts.userEmail ? { email: opts.userEmail } : null },
          error: null,
        }),
      },
    };
    const isAdmin = vi.fn(async (email: string) => opts.admins.includes(email));
    return {
      auth: createSupabaseAuth(user as never, isAdmin),
      signInWithOtp,
      exchangeCodeForSession,
      verifyOtp,
      isAdmin,
    };
  };

  it('solo envía el enlace a correos de la lista de admins', async () => {
    const { auth, signInWithOtp } = setup({ admins: ['a@indigo.bo'] });
    await auth.requestLink(' A@indigo.bo', 'https://s/es/admin/callback');
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'a@indigo.bo',
      options: { emailRedirectTo: 'https://s/es/admin/callback' },
    });
    await auth.requestLink('otro@x.co', 'https://s/cb');
    expect(signInWithOtp).toHaveBeenCalledTimes(1);
  });

  it('completa el ingreso con el código del enlace o con token_hash', async () => {
    const { auth, exchangeCodeForSession, verifyOtp } = setup({ admins: [] });
    expect(await auth.completeLogin(new URLSearchParams('code=abc'))).toBe(true);
    expect(exchangeCodeForSession).toHaveBeenCalledWith('abc');
    expect(await auth.completeLogin(new URLSearchParams('token_hash=t&type=magiclink'))).toBe(true);
    expect(verifyOtp).toHaveBeenCalledWith({ token_hash: 't', type: 'magiclink' });
    expect(await auth.completeLogin(new URLSearchParams())).toBe(false);
  });

  it('una sesión de alguien que ya no es admin no entra', async () => {
    expect(await setup({ admins: ['a@x.co'], userEmail: 'a@x.co' }).auth.currentAdmin()).toBe(
      'a@x.co',
    );
    expect(await setup({ admins: [], userEmail: 'a@x.co' }).auth.currentAdmin()).toBeNull();
    expect(await setup({ admins: ['a@x.co'], userEmail: null }).auth.currentAdmin()).toBeNull();
  });
});
