import { describe, expect, it } from 'vitest';
import { hexToRgb, waveDots } from './particles';

const frame = (over: Partial<Parameters<typeof waveDots>[0]> = {}) =>
  waveDots({ width: 1200, height: 500, time: 1, pointer: null, dpr: 1, ...over });

describe('waveDots', () => {
  it('dibuja una ola en perspectiva dentro del lienzo', () => {
    const dots = frame();
    expect(dots.length).toBeGreaterThan(1000);
    for (const d of dots) {
      expect(d.x).toBeGreaterThanOrEqual(-4);
      expect(d.x).toBeLessThanOrEqual(1204);
      expect(d.y).toBeGreaterThanOrEqual(0);
      expect(d.y).toBeLessThanOrEqual(500);
      expect(d.alpha).toBeGreaterThan(0);
      expect(d.alpha).toBeLessThanOrEqual(1);
    }
  });

  it('los puntos lejanos son más tenues y pequeños que los cercanos', () => {
    const dots = frame();
    const near = dots.filter((d) => d.row === 0);
    const far = dots.filter((d) => d.row === 40);
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(avg(far.map((d) => d.alpha))).toBeLessThan(avg(near.map((d) => d.alpha)));
    expect(avg(far.map((d) => d.size))).toBeLessThan(avg(near.map((d) => d.size)));
  });

  it('la superficie se mueve con el tiempo', () => {
    expect(frame({ time: 1 })[500]!.y).not.toBeCloseTo(frame({ time: 2.5 })[500]!.y, 2);
  });

  it('el cursor levanta los puntos cercanos y los tiñe de naranja', () => {
    const still = frame();
    const target = still[Math.floor(still.length / 2)]!;
    const lifted = frame({ pointer: { x: target.x, y: target.y } });
    const near = lifted.filter((d) => Math.hypot(d.x - target.x, d.y - target.y) < 40);
    expect(near.some((d) => d.warm > 0.5)).toBe(true);
    expect(still.every((d) => d.warm === 0)).toBe(true);
  });
});

describe('hexToRgb', () => {
  it('convierte un hex de 6 dígitos a 0–255', () => {
    expect(hexToRgb('#ff5a1f')).toEqual([255, 90, 31]);
  });
});
