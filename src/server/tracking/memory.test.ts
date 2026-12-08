import { describe, expect, it } from 'vitest';
import { createMemoryQuoteStore } from '../quotes/doubles';
import { createMemoryProjectReader, demoCode } from './memory';

const hash = (code: string) => `h:${code}`;

describe('createMemoryProjectReader', () => {
  it('encuentra un proyecto recién cotizado, en su primera fase', async () => {
    const store = createMemoryQuoteStore();
    await store.create(
      {
        locale: 'es',
        projectTypes: ['web'],
        stage: 'idea',
        problem: 'x'.repeat(30),
        timeline: 'asap',
        budget: 'b1',
        name: 'Ana',
        email: 'a@b.co',
        company: '',
        phone: '',
        privacy: true,
      },
      'h:IND-1111-1111',
    );
    const view = await createMemoryProjectReader(store, hash).find('h:IND-1111-1111', 'es');
    expect(view).toMatchObject({ name: 'Ana', currentPhase: 'quote_received', progress: 0 });
    expect(view!.phases).toHaveLength(7);
    expect(view!.phases[0]!.state).toBe('active');
  });

  it('trae un proyecto de demostración con novedades y entregables', async () => {
    const reader = createMemoryProjectReader(createMemoryQuoteStore(), hash);
    const view = await reader.find(hash(demoCode), 'en');
    expect(view!.updates.length).toBeGreaterThan(0);
    expect(view!.items.length).toBeGreaterThan(0);
    expect(view!.contact).not.toBeNull();
  });

  it('un hash desconocido no encuentra nada', async () => {
    expect(
      await createMemoryProjectReader(createMemoryQuoteStore(), hash).find('x', 'es'),
    ).toBeNull();
  });
});
