import { describe, expect, it } from 'vitest';
import { statesFor } from './phases';

describe('statesFor', () => {
  it('al mover la fase actual, las anteriores quedan listas y las siguientes pendientes', () => {
    expect(statesFor('design')).toEqual({
      quote_received: 'done',
      proposal: 'done',
      design: 'active',
      development: 'pending',
      qa: 'pending',
      documentation: 'pending',
      delivered: 'pending',
    });
  });

  it('entregado deja todo listo', () => {
    expect(Object.values(statesFor('delivered')).every((s) => s === 'done')).toBe(true);
  });
});
