import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryRateLimiter } from '../quotes/doubles';
import { lookupProject, type TrackDeps } from './lookupProject';
import type { ProjectView } from './ports';

const project: ProjectView = {
  name: 'Empresa SRL',
  currentPhase: 'design',
  progress: 35,
  updatedAt: '2026-12-08T10:00:00Z',
  phases: [],
  updates: [],
  items: [],
  contact: null,
};

let deps: TrackDeps;
let asked: { hash: string; locale: string }[];

beforeEach(() => {
  asked = [];
  deps = {
    reader: {
      async find(hash, locale) {
        asked.push({ hash, locale });
        return hash === 'hash:IND-7K3M-Q9XA' ? project : null;
      },
    },
    limiters: [createMemoryRateLimiter(3, 60_000), createMemoryRateLimiter(5, 3_600_000)],
    hashCode: (code) => `hash:${code}`,
    hashIp: (ip) => `ip:${ip}`,
  };
});

describe('lookupProject', () => {
  it('busca por el hash del código ya normalizado y en el idioma pedido', async () => {
    const result = await lookupProject(
      { code: ' ind 7k3m q9xa ', locale: 'en' },
      { ip: '1.1.1.1' },
      deps,
    );
    expect(result).toEqual({ ok: true, project });
    expect(asked).toEqual([{ hash: 'hash:IND-7K3M-Q9XA', locale: 'en' }]);
  });

  it('un código con forma inválida no llega a la base', async () => {
    const result = await lookupProject({ code: 'hola', locale: 'es' }, { ip: '1.1.1.1' }, deps);
    expect(result).toEqual({ ok: false, status: 400, error: 'format' });
    expect(asked).toHaveLength(0);
  });

  it('un código que no existe responde «no encontrado»', async () => {
    const result = await lookupProject(
      { code: 'IND-0000-0000', locale: 'es' },
      { ip: '1.1.1.1' },
      deps,
    );
    expect(result).toEqual({ ok: false, status: 404, error: 'notFound' });
  });

  it('el idioma desconocido cae en español', async () => {
    await lookupProject({ code: 'IND-7K3M-Q9XA', locale: 'fr' }, { ip: '1.1.1.1' }, deps);
    expect(asked[0]!.locale).toBe('es');
  });

  it('limita los intentos por IP con una pausa corta y otra larga', async () => {
    const tryOnce = (ip: string) =>
      lookupProject({ code: 'IND-0000-0000', locale: 'es' }, { ip }, deps);
    for (let i = 0; i < 3; i++) await tryOnce('2.2.2.2');
    expect(await tryOnce('2.2.2.2')).toEqual({ ok: false, status: 429, error: 'rate' });
    expect((await tryOnce('3.3.3.3')).ok).toBe(false);
    expect(await tryOnce('3.3.3.3')).toMatchObject({ status: 404 });
  });

  it('pasado el cupo, ni un código válido entra', async () => {
    for (let i = 0; i < 3; i++) {
      await lookupProject({ code: 'IND-0000-0000', locale: 'es' }, { ip: '4.4.4.4' }, deps);
    }
    const result = await lookupProject(
      { code: 'IND-7K3M-Q9XA', locale: 'es' },
      { ip: '4.4.4.4' },
      deps,
    );
    expect(result).toMatchObject({ ok: false, status: 429 });
  });

  it('si la base falla, avisa con un error del servidor', async () => {
    deps.reader = {
      find: async () => {
        throw new Error('caída');
      },
    };
    const result = await lookupProject(
      { code: 'IND-7K3M-Q9XA', locale: 'es' },
      { ip: '1.1.1.1' },
      deps,
    );
    expect(result).toEqual({ ok: false, status: 500, error: 'server' });
  });
});
