import { describe, expect, it } from 'vitest';
import { dictionaries } from './dictionaries';

// Algunas listas viven en una sola cadena separada por « · »: ambos idiomas deben tener
// la misma cantidad de elementos, o la página mostraría puntos de más o de menos.
const count = (text: string) => text.split(' · ').length;
const services = ['web', 'mobile', 'custom', 'automation', 'design', 'ai'] as const;

describe('listas con separador', () => {
  it.each(services)('«Qué incluye» de %s tiene 4 elementos en ambos idiomas', (id) => {
    expect(count(dictionaries.es.services[id].includes)).toBe(4);
    expect(count(dictionaries.en.services[id].includes)).toBe(4);
  });

  it('la ruta del propósito tiene las mismas paradas en ambos idiomas', () => {
    expect(count(dictionaries.en.purpose.route)).toBe(count(dictionaries.es.purpose.route));
  });
});
