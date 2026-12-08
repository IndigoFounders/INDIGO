import { describe, expect, it } from 'vitest';
import { createRecordingMailer } from '../quotes/doubles';
import { createMemoryDb } from '../dev/memoryDb';
import { regenerateCode } from './regenerateCode';

const setup = async () => {
  const db = createMemoryDb({ hashCode: (c) => `h:${c}`, seedDemo: false });
  const { projectId } = await db.create(
    {
      locale: 'en',
      projectTypes: ['web'],
      stage: 'idea',
      problem: 'x'.repeat(30),
      timeline: 'asap',
      budget: 'b1',
      name: 'Ana',
      email: 'ana@b.co',
      company: '',
      phone: '',
      privacy: true,
    },
    'h:IND-OLD0-0000',
  );
  const mailer = createRecordingMailer();
  const deps = {
    repo: db,
    mailer,
    hashCode: (c: string) => `h:${c}`,
    newCode: () => 'IND-NEW0-0001',
    siteUrl: 'https://s.co',
  };
  return { db, mailer, deps, projectId };
};

describe('regenerateCode', () => {
  it('cambia el código, invalida el anterior y lo envía al cliente en su idioma', async () => {
    const { db, mailer, deps, projectId } = await setup();
    const result = await regenerateCode(projectId, deps);
    expect(result).toEqual({ ok: true, code: 'IND-NEW0-0001', emailed: true });
    expect(await db.find('h:IND-OLD0-0000', 'en')).toBeNull();
    expect(await db.find('h:IND-NEW0-0001', 'en')).not.toBeNull();
    expect(mailer.sent[0]).toMatchObject({ to: 'ana@b.co' });
    expect(mailer.sent[0]!.subject).toMatch(/new/i);
    expect(mailer.sent[0]!.text).toContain('IND-NEW0-0001');
    expect(mailer.sent[0]!.text).toContain('https://s.co/en/seguimiento');
  });

  it('si el correo falla, igual devuelve el código para dárselo a mano', async () => {
    const { deps, projectId } = await setup();
    const result = await regenerateCode(projectId, {
      ...deps,
      mailer: {
        send: async () => {
          throw new Error('caído');
        },
      },
    });
    expect(result).toEqual({ ok: true, code: 'IND-NEW0-0001', emailed: false });
  });

  it('un proyecto que no existe no cambia nada', async () => {
    const { deps, mailer } = await setup();
    expect(await regenerateCode('nope', deps)).toEqual({ ok: false });
    expect(mailer.sent).toHaveLength(0);
  });
});
