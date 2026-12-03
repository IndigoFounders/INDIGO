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

  it('el cursor levanta los puntos cercanos y los tiñe de índigo', () => {
    const still = frame();
    const target = still[Math.floor(still.length / 2)]!;
    const lifted = frame({ pointer: { x: target.x, y: target.y } });
    const near = lifted.filter((d) => Math.hypot(d.x - target.x, d.y - target.y) < 40);
    expect(near.some((d) => d.warm > 0.5)).toBe(true);
    expect(still.every((d) => d.warm === 0)).toBe(true);
  });
});

describe('brillo índigo de la ola', () => {
  it('sin cursor ni pulso, bandas de puntos ya brillan en índigo', () => {
    const dots = frame();
    const tinted = dots.filter((d) => d.tint > 0.3).length;
    expect(tinted).toBeGreaterThan(dots.length * 0.25);
    expect(tinted).toBeLessThan(dots.length * 0.9);
    for (const d of dots) {
      expect(d.tint).toBeGreaterThanOrEqual(0);
      expect(d.tint).toBeLessThanOrEqual(1);
    }
  });

  it('las bandas índigo recorren la ola con el tiempo', () => {
    const a = frame({ time: 1 });
    const b = frame({ time: 3 });
    expect(a[700]!.tint).not.toBeCloseTo(b[700]!.tint, 2);
  });
});

describe('hexToRgb', () => {
  it('convierte un hex de 6 dígitos a 0–255', () => {
    expect(hexToRgb('#ff5a1f')).toEqual([255, 90, 31]);
  });
});

describe('pulso de señal', () => {
  it('una onda índigo recorre el mar desde el centro sin necesidad del cursor', () => {
    const dots = frame({ pulse: 0.4 });
    expect(dots.some((d) => d.warm > 0.4)).toBe(true);
    // La onda es un anillo: la mayoría de los puntos siguen sin teñir.
    expect(dots.filter((d) => d.warm > 0.1).length).toBeLessThan(dots.length / 4);
  });

  it('la onda se aleja del centro con el tiempo', () => {
    const center = 600;
    const ring = (pulse: number) => {
      const warm = frame({ pulse }).filter((d) => d.warm > 0.3);
      return warm.reduce((s, d) => s + Math.abs(d.x - center), 0) / warm.length;
    };
    expect(ring(0.6)).toBeGreaterThan(ring(0.2));
  });
});
