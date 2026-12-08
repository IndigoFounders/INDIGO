import { createClient } from '@supabase/supabase-js';
import { afterAll, describe, expect, it } from 'vitest';
import type { Quote } from '../../src/lib/quote/schema';
import { createSupabaseAdminRepo } from '../../src/server/admin/supabase';
import { createSupabaseQuoteStore } from '../../src/server/quotes/supabase';
import { createSupabaseProjectReader } from '../../src/server/tracking/supabase';

// Requiere Supabase local: `npm run db:start` y luego las variables de `supabase status -o env`.
const url = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const service = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY ?? '', {
  auth: { persistSession: false },
});
const repo = createSupabaseAdminRepo(service);
const store = createSupabaseQuoteStore(service);
const reader = createSupabaseProjectReader(service);

const quote: Quote = {
  locale: 'en',
  projectTypes: ['app'],
  stage: 'design',
  problem: 'Prueba de integración del panel',
  timeline: 'half',
  budget: 'b2',
  name: 'Cliente del panel',
  email: 'panel@example.com',
  company: 'Panel SRL',
  phone: '',
  privacy: true,
};

const quoteIds: string[] = [];
const memberIds: string[] = [];

afterAll(async () => {
  await service.from('projects').delete().like('code_hash', 'it-admin-%');
  if (quoteIds.length) await service.from('quotes').delete().in('id', quoteIds);
  if (memberIds.length) await service.from('team_members').delete().in('id', memberIds);
});

describe('panel contra la base', () => {
  it('lo que edita el admin lo lee el cliente', async () => {
    const hash = `it-admin-${crypto.randomUUID()}`;
    const { quoteId, projectId } = await store.create(quote, hash);
    quoteIds.push(quoteId);

    expect((await repo.listQuotes('new')).some((q) => q.id === quoteId)).toBe(true);
    await repo.updateQuote(quoteId, { status: 'accepted', adminNotes: 'Firmado' });
    expect(await repo.getQuote(quoteId)).toMatchObject({
      status: 'accepted',
      adminNotes: 'Firmado',
      projectId,
    });

    await repo.saveMember(null, {
      name: 'Integración',
      roleEs: 'Rol',
      roleEn: 'Role',
      email: null,
      position: 99,
    });
    const member = (await repo.listTeam()).find((m) => m.name === 'Integración')!;
    memberIds.push(member.id);

    await repo.updateProject(projectId, {
      name: 'App Panel',
      currentPhase: 'design',
      progress: 25,
      contactId: member.id,
    });
    await repo.updatePhase(projectId, 'design', {
      state: 'active',
      startsOn: '2026-12-01',
      endsOn: null,
    });
    await repo.addUpdate(projectId, { bodyEs: 'Hola', bodyEn: 'Hello' });
    await repo.addLink(projectId, { title: 'Figma', url: 'https://figma.com/x' });
    await repo.addFile(projectId, {
      title: 'Contrato',
      name: 'contrato final.pdf',
      type: 'application/pdf',
      data: new TextEncoder().encode('%PDF-1.4').buffer,
    });

    const view = await reader.find(hash, 'en');
    expect(view).toMatchObject({ name: 'App Panel', currentPhase: 'design', progress: 25 });
    expect(view!.updates[0]!.body).toBe('Hello');
    expect(view!.items.map((i) => i.title)).toEqual(['Figma', 'Contrato']);
    expect(view!.items[1]!.url).toMatch(/^https?:\/\/.+token=/);
    expect(view!.contact).toMatchObject({ name: 'Integración', role: 'Role' });

    const detail = (await repo.getProject(projectId))!;
    expect(detail.client).toEqual({ name: quote.name, email: quote.email, locale: 'en' });
    await repo.deleteItem(projectId, detail.items[1]!.id);
    await repo.deleteUpdate(projectId, detail.updates[0]!.id);
    const after = (await repo.getProject(projectId))!;
    expect(after.items).toHaveLength(1);
    expect(after.updates).toHaveLength(0);

    const newHash = `it-admin-${crypto.randomUUID()}`;
    await repo.setCodeHash(projectId, newHash);
    expect(await reader.find(hash, 'es')).toBeNull();
    expect(await reader.find(newHash, 'es')).not.toBeNull();
  });
});
