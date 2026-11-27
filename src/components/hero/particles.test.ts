import { describe, expect, it } from 'vitest';
import { AMPLITUDE, gridPositions, pointerLift, wave } from './particles';

describe('gridPositions', () => {
  it('genera una malla centrada de columnas × filas puntos (x, y, z)', () => {
    const grid = gridPositions(4, 3, 8, 6);
    expect(grid).toHaveLength(4 * 3 * 3);
    const xs = [...grid].filter((_, i) => i % 3 === 0);
    const zs = [...grid].filter((_, i) => i % 3 === 2);
    expect(Math.min(...xs)).toBeCloseTo(-4);
    expect(Math.max(...xs)).toBeCloseTo(4);
    expect(Math.min(...zs)).toBeCloseTo(-3);
    expect(Math.max(...zs)).toBeCloseTo(3);
    expect([...grid].filter((_, i) => i % 3 === 1).every((y) => y === 0)).toBe(true);
  });
});

describe('wave', () => {
  it('se mantiene dentro de la amplitud', () => {
    for (let x = -10; x <= 10; x += 0.7)
      for (let z = -6; z <= 6; z += 0.9)
        for (const t of [0, 1.3, 7.1])
          expect(Math.abs(wave(x, z, t))).toBeLessThanOrEqual(AMPLITUDE);
  });

  it('cambia con el tiempo: la superficie respira', () => {
    expect(wave(1, 1, 0)).not.toBeCloseTo(wave(1, 1, 1.5), 3);
  });

  it('su cresta sigue la pendiente 1:2 de la marca', () => {
    // Avanzar 2 en x y 1 en z mantiene la fase de la cresta principal.
    const a = wave(0, 0, 0);
    const b = wave(2, 1, 0);
    expect(b).toBeCloseTo(a, 5);
  });
});

describe('pointerLift', () => {
  it('levanta los puntos cerca del cursor y se desvanece lejos', () => {
    const near = pointerLift(0, 0, { x: 0, z: 0 });
    const far = pointerLift(6, 0, { x: 0, z: 0 });
    expect(near).toBeGreaterThan(0.3);
    expect(far).toBeLessThan(0.01);
  });

  it('no hace nada sin cursor', () => {
    expect(pointerLift(0, 0, null)).toBe(0);
  });
});
