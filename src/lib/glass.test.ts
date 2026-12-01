import { describe, expect, it } from 'vitest';
import { edgeDisplacement } from './glass';

// Vidrio líquido: el fondo se desplaza solo cerca del borde, hacia dentro, como una lente.
describe('edgeDisplacement', () => {
  const box = { width: 400, height: 60, radius: 30, edge: 16 };

  it('en el centro no deforma nada', () => {
    expect(edgeDisplacement(200, 30, box)).toEqual({ dx: 0, dy: 0 });
  });

  it('en el borde izquierdo empuja hacia dentro (a la derecha) con toda la fuerza', () => {
    const { dx, dy } = edgeDisplacement(0.5, 30, { ...box, radius: 0 });
    expect(dx).toBeGreaterThan(0.9);
    expect(Math.abs(dy)).toBeLessThan(0.05);
  });

  it('en el borde inferior empuja hacia arriba', () => {
    const { dx, dy } = edgeDisplacement(200, 59.5, box);
    expect(dy).toBeLessThan(-0.9);
    expect(Math.abs(dx)).toBeLessThan(0.05);
  });

  it('la fuerza cae a cero al pasar la franja del borde', () => {
    expect(edgeDisplacement(200, 17, box)).toEqual({ dx: 0, dy: 0 });
  });
});
