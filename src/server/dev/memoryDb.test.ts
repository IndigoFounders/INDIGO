import { beforeEach, describe, expect, it } from 'vitest';
import type { Quote } from '../../lib/quote/schema';
import { createMemoryDb, type MemoryDb } from './memoryDb';

const quote: Quote = {
  locale: 'en',
  projectTypes: ['web'],
  stage: 'idea',
  problem: 'Necesitamos vender en línea en todo el país.',
  timeline: 'asap',
  budget: 'b1',
  name: 'Ana',
  email: 'ana@b.co',
  company: 'Acme',
  phone: '',
  privacy: true,
};

let db: MemoryDb;
beforeEach(() => {
  db = createMemoryDb({ hashCode: (c) => `h:${c}`, seedDemo: false });
});

describe('memoryDb como almacén del cotizador y del panel', () => {
  it('una cotización nueva aparece en la bandeja y su proyecto en la lista', async () => {
    const { quoteId, projectId } = await db.create(quote, 'h:IND-1');
    const quotes = await db.listQuotes();
    expect(quotes).toMatchObject([{ id: quoteId, status: 'new', name: 'Ana', company: 'Acme' }]);
    expect(await db.listQuotes('accepted')).toEqual([]);
    const detail = await db.getQuote(quoteId);
    expect(detail).toMatchObject({ problem: quote.problem, projectId, locale: 'en' });
    expect(await db.listProjects()).toMatchObject([{ id: projectId, name: 'Acme', progress: 0 }]);
  });

  it('el admin cambia estado y notas de la cotización', async () => {
    const { quoteId } = await db.create(quote, 'h:IND-1');
    await db.updateQuote(quoteId, { status: 'reviewing', adminNotes: 'Llamar el lunes' });
    expect(await db.getQuote(quoteId)).toMatchObject({
      status: 'reviewing',
      adminNotes: 'Llamar el lunes',
    });
  });

  it('lo que el admin edita en el proyecto lo ve el cliente', async () => {
    const { projectId } = await db.create(quote, 'h:IND-1');
    await db.saveMember(null, {
      name: 'Camilo',
      roleEs: 'Dirección',
      roleEn: 'Director',
      email: null,
      position: 0,
    });
    const [member] = await db.listTeam();
    await db.updateProject(projectId, {
      name: 'Tienda Acme',
      currentPhase: 'design',
      progress: 30,
      contactId: member!.id,
    });
    await db.updatePhase(projectId, 'design', {
      state: 'active',
      startsOn: '2026-12-10',
      endsOn: null,
    });
    await db.addUpdate(projectId, { bodyEs: 'Empezamos', bodyEn: 'Started' });
    await db.addLink(projectId, { title: 'Figma', url: 'https://figma.com/x' });
    await db.addFile(projectId, {
      title: 'Contrato',
      name: 'c.pdf',
      type: 'application/pdf',
      data: new ArrayBuffer(4),
    });

    const view = await db.find('h:IND-1', 'en');
    expect(view).toMatchObject({ name: 'Tienda Acme', currentPhase: 'design', progress: 30 });
    expect(view!.phases.find((p) => p.phase === 'design')).toMatchObject({
      state: 'active',
      startsOn: '2026-12-10',
    });
    expect(view!.updates).toEqual([{ body: 'Started', publishedAt: expect.any(String) }]);
    expect(view!.items.map((i) => i.title)).toEqual(['Figma', 'Contrato']);
    expect(view!.contact).toMatchObject({ name: 'Camilo', role: 'Director' });

    const detail = await db.getProject(projectId);
    expect(detail!.client).toEqual({ name: 'Ana', email: 'ana@b.co', locale: 'en' });
    await db.deleteUpdate(projectId, detail!.updates[0]!.id);
    await db.deleteItem(projectId, detail!.items[0]!.id);
    expect((await db.getProject(projectId))!.updates).toEqual([]);
    expect((await db.getProject(projectId))!.items).toHaveLength(1);
  });

  it('regenerar el código invalida el anterior', async () => {
    const { projectId } = await db.create(quote, 'h:IND-1');
    await db.setCodeHash(projectId, 'h:IND-2');
    expect(await db.find('h:IND-1', 'es')).toBeNull();
    expect(await db.find('h:IND-2', 'es')).not.toBeNull();
  });

  it('el equipo se edita y se borra', async () => {
    await db.saveMember(null, { name: 'A', roleEs: 'r', roleEn: 'r', email: null, position: 1 });
    await db.saveMember(null, { name: 'B', roleEs: 'r', roleEn: 'r', email: null, position: 0 });
    let team = await db.listTeam();
    expect(team.map((m) => m.name)).toEqual(['B', 'A']);
    await db.saveMember(team[0]!.id, { ...team[0]!, name: 'Bea' });
    await db.deleteMember(team[1]!.id);
    team = await db.listTeam();
    expect(team.map((m) => m.name)).toEqual(['Bea']);
  });

  it('puede sembrar el proyecto de demostración', async () => {
    const seeded = createMemoryDb({ hashCode: (c) => `h:${c}`, seedDemo: true });
    expect(await seeded.find('h:IND-7Q4K-2M9X', 'es')).toMatchObject({
      name: 'Norte Viajes',
      progress: 52,
    });
    expect((await seeded.listTeam()).length).toBeGreaterThan(0);
  });
});
