import { describe, expect, it } from 'vitest';
import { parseAdminForm } from './forms';

const form = (entries: Record<string, string | Blob>) => {
  const data = new FormData();
  for (const [k, v] of Object.entries(entries)) data.append(k, v);
  return data;
};

describe('parseAdminForm', () => {
  it('estado y notas de una cotización', () => {
    expect(
      parseAdminForm(form({ intent: 'quote', status: 'accepted', adminNotes: ' ok ' })),
    ).toEqual({
      ok: true,
      value: { intent: 'quote', status: 'accepted', adminNotes: 'ok' },
    });
    expect(parseAdminForm(form({ intent: 'quote', status: 'otro', adminNotes: '' })).ok).toBe(
      false,
    );
  });

  it('datos del proyecto: avance entre 0 y 100 y contacto opcional', () => {
    const ok = parseAdminForm(
      form({
        intent: 'project',
        name: 'Acme',
        currentPhase: 'design',
        progress: '40',
        contactId: '',
      }),
    );
    expect(ok).toEqual({
      ok: true,
      value: {
        intent: 'project',
        name: 'Acme',
        currentPhase: 'design',
        progress: 40,
        contactId: null,
      },
    });
    expect(
      parseAdminForm(
        form({
          intent: 'project',
          name: 'Acme',
          currentPhase: 'design',
          progress: '140',
          contactId: '',
        }),
      ).ok,
    ).toBe(false);
  });

  it('fechas de fase vacías quedan en null', () => {
    expect(
      parseAdminForm(
        form({ intent: 'phase', phase: 'qa', state: 'done', startsOn: '2026-12-01', endsOn: '' }),
      ),
    ).toEqual({
      ok: true,
      value: { intent: 'phase', phase: 'qa', state: 'done', startsOn: '2026-12-01', endsOn: null },
    });
    expect(
      parseAdminForm(
        form({ intent: 'phase', phase: 'qa', state: 'done', startsOn: 'ayer', endsOn: '' }),
      ).ok,
    ).toBe(false);
  });

  it('una novedad necesita texto en español; el inglés es opcional', () => {
    expect(parseAdminForm(form({ intent: 'update', bodyEs: 'Hola', bodyEn: '' }))).toMatchObject({
      ok: true,
    });
    expect(parseAdminForm(form({ intent: 'update', bodyEs: '  ', bodyEn: 'Hi' })).ok).toBe(false);
  });

  it('los enlaces solo pueden ser http o https', () => {
    expect(
      parseAdminForm(form({ intent: 'link', title: 'Figma', url: 'https://figma.com/x' })).ok,
    ).toBe(true);
    expect(
      parseAdminForm(form({ intent: 'link', title: 'Mal', url: 'javascript:alert(1)' })).ok,
    ).toBe(false);
  });

  it('un archivo vacío o de más de 50 MB no pasa', () => {
    const file = new File(['hola'], 'propuesta.pdf', { type: 'application/pdf' });
    expect(parseAdminForm(form({ intent: 'file', title: 'Propuesta', file }))).toMatchObject({
      ok: true,
      value: { intent: 'file', title: 'Propuesta' },
    });
    expect(
      parseAdminForm(form({ intent: 'file', title: 'X', file: new File([], 'v.pdf') })).ok,
    ).toBe(false);
    const big = new File([new Uint8Array(1)], 'big.bin');
    Object.defineProperty(big, 'size', { value: 50 * 1024 * 1024 + 1 });
    expect(parseAdminForm(form({ intent: 'file', title: 'X', file: big })).ok).toBe(false);
  });

  it('miembro del equipo', () => {
    expect(
      parseAdminForm(
        form({
          intent: 'member',
          id: '',
          name: 'Ana',
          roleEs: 'Diseño',
          roleEn: 'Design',
          email: '',
          position: '2',
        }),
      ),
    ).toEqual({
      ok: true,
      value: {
        intent: 'member',
        id: null,
        name: 'Ana',
        roleEs: 'Diseño',
        roleEn: 'Design',
        email: null,
        position: 2,
      },
    });
  });

  it('acciones sin datos y una intención desconocida', () => {
    expect(parseAdminForm(form({ intent: 'regenerate' }))).toEqual({
      ok: true,
      value: { intent: 'regenerate' },
    });
    expect(parseAdminForm(form({ intent: 'deleteItem', id: 'i1' }))).toEqual({
      ok: true,
      value: { intent: 'deleteItem', id: 'i1' },
    });
    expect(parseAdminForm(form({ intent: 'dropTables' })).ok).toBe(false);
  });
});
