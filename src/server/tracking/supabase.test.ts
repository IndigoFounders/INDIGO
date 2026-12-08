import { describe, expect, it, vi } from 'vitest';
import { createSupabaseProjectReader, toProjectView, type ProjectRow } from './supabase';

const row: ProjectRow = {
  name: 'Empresa SRL',
  current_phase: 'design',
  progress: 35,
  updated_at: '2026-12-08T10:00:00Z',
  project_phases: [
    { phase: 'design', state: 'active', starts_on: '2026-12-01', ends_on: null },
    { phase: 'quote_received', state: 'done', starts_on: null, ends_on: null },
    { phase: 'proposal', state: 'done', starts_on: null, ends_on: '2026-11-30' },
  ],
  project_updates: [
    { body_es: 'Primera', body_en: 'First', published_at: '2026-12-01T00:00:00Z' },
    { body_es: 'Segunda', body_en: '', published_at: '2026-12-05T00:00:00Z' },
  ],
  project_items: [
    { kind: 'file', title: 'Contrato', url: null, storage_path: 'p/contrato.pdf', position: 2 },
    {
      kind: 'link',
      title: 'Prototipo',
      url: 'https://figma.com/x',
      storage_path: null,
      position: 1,
    },
  ],
  contact: {
    name: 'Camilo Zuleta',
    role_es: 'Dirección general',
    role_en: 'Managing director',
    email: 'c@x.co',
  },
};

describe('toProjectView', () => {
  it('ordena fases, novedades y entregables y elige el idioma', () => {
    const view = toProjectView(row, 'en', { 'p/contrato.pdf': 'https://signed/1' });
    expect(view.phases.map((p) => p.phase)).toEqual(['quote_received', 'proposal', 'design']);
    expect(view.phases[1]).toEqual({
      phase: 'proposal',
      state: 'done',
      startsOn: null,
      endsOn: '2026-11-30',
    });
    // Sin traducción, la novedad sale en español.
    expect(view.updates).toEqual([
      { body: 'Segunda', publishedAt: '2026-12-05T00:00:00Z' },
      { body: 'First', publishedAt: '2026-12-01T00:00:00Z' },
    ]);
    expect(view.items).toEqual([
      { kind: 'link', title: 'Prototipo', url: 'https://figma.com/x' },
      { kind: 'file', title: 'Contrato', url: 'https://signed/1' },
    ]);
    expect(view.contact).toEqual({
      name: 'Camilo Zuleta',
      role: 'Managing director',
      email: 'c@x.co',
    });
  });

  it('un archivo sin enlace firmado no se muestra', () => {
    expect(toProjectView(row, 'es', {}).items.map((i) => i.title)).toEqual(['Prototipo']);
  });

  it('nunca expone la ruta interna del archivo', () => {
    expect(
      JSON.stringify(toProjectView(row, 'es', { 'p/contrato.pdf': 'https://signed/1' })),
    ).not.toContain('p/contrato.pdf');
  });
});

describe('createSupabaseProjectReader', () => {
  const fakeDb = (data: ProjectRow | null) => {
    const eq = vi.fn(() => ({ maybeSingle: async () => ({ data, error: null }) }));
    const createSignedUrls = vi.fn(async (paths: string[]) => ({
      data: paths.map((path) => ({ path, signedUrl: `https://signed/${path}`, error: null })),
      error: null,
    }));
    return {
      eq,
      createSignedUrls,
      db: {
        from: () => ({ select: () => ({ eq }) }),
        storage: { from: () => ({ createSignedUrls }) },
      },
    };
  };

  it('busca por hash y firma los archivos por 10 minutos', async () => {
    const { db, eq, createSignedUrls } = fakeDb(row);
    const view = await createSupabaseProjectReader(db as never).find('abc', 'es');
    expect(eq).toHaveBeenCalledWith('code_hash', 'abc');
    expect(createSignedUrls).toHaveBeenCalledWith(['p/contrato.pdf'], 600);
    expect(view?.items[1]).toEqual({
      kind: 'file',
      title: 'Contrato',
      url: 'https://signed/p/contrato.pdf',
    });
  });

  it('devuelve null si no hay proyecto', async () => {
    const { db } = fakeDb(null);
    expect(await createSupabaseProjectReader(db as never).find('nope', 'es')).toBeNull();
  });
});
