import { describe, expect, it } from 'vitest';
import { countLabel } from './countUp';

describe('countLabel', () => {
  it('arranca en cero y termina en la cifra real, con el mismo ancho', () => {
    expect(countLabel('06', 0)).toBe('00');
    expect(countLabel('06', 1)).toBe('06');
    expect(countLabel('120', 0)).toBe('000');
  });

  it('avanza sin pasarse y frena al final', () => {
    const values = [0, 0.25, 0.5, 0.75, 1].map((p) => Number(countLabel('40', p)));
    expect(values).toEqual([...values].sort((a, b) => a - b));
    expect(Math.max(...values)).toBe(40);
    // Curva que frena: a la mitad del tiempo ya va más allá de la mitad.
    expect(values[2]).toBeGreaterThan(20);
  });

  it('acota el progreso fuera de 0..1', () => {
    expect(countLabel('05', -1)).toBe('00');
    expect(countLabel('05', 2)).toBe('05');
  });
});
