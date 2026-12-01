import { describe, expect, it } from 'vitest';
import { createField, projectField } from './ambient';

const view = {
  width: 1440,
  height: 900,
  scroll: 0,
  time: 0,
  pointer: [0, 0] as [number, number],
  dpr: 1,
};

describe('createField', () => {
  it('reparte las partículas en un volumen y siempre igual con la misma semilla', () => {
    const a = createField(300, 7);
    expect(a).toHaveLength(300);
    expect(createField(300, 7)).toEqual(a);
    expect(createField(300, 8)).not.toEqual(a);
    for (const p of a) {
      expect(Math.abs(p.x)).toBeLessThanOrEqual(1);
      expect(Math.abs(p.y)).toBeLessThanOrEqual(1);
      expect(p.z).toBeGreaterThan(0);
      expect(p.z).toBeLessThanOrEqual(1);
    }
  });
});

describe('projectField', () => {
  const field = createField(400, 3);

  it('proyecta en perspectiva dentro del lienzo, con alfa válido', () => {
    const dots = projectField(field, view);
    expect(dots.length).toBeGreaterThan(100);
    for (const d of dots) {
      expect(d.x).toBeGreaterThanOrEqual(0);
      expect(d.x).toBeLessThanOrEqual(view.width);
      expect(d.y).toBeGreaterThanOrEqual(0);
      expect(d.y).toBeLessThanOrEqual(view.height);
      expect(d.alpha).toBeGreaterThan(0);
      expect(d.alpha).toBeLessThanOrEqual(1);
    }
  });

  it('las partículas cercanas se ven más grandes que las lejanas', () => {
    const dots = projectField(field, view);
    const near = dots.filter((d) => d.depth < 0.3);
    const far = dots.filter((d) => d.depth > 0.7);
    const avg = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
    expect(avg(near.map((d) => d.size))).toBeGreaterThan(avg(far.map((d) => d.size)));
  });

  it('al hacer scroll la cámara avanza entre las partículas', () => {
    const before = projectField(field, view);
    const after = projectField(field, { ...view, scroll: 600 });
    const moved = before.filter((d, i) => after[i] && Math.abs(after[i]!.depth - d.depth) > 0.01);
    expect(moved.length).toBeGreaterThan(before.length / 2);
  });

  it('el cursor desplaza más las partículas cercanas que las lejanas (paralaje)', () => {
    const one = [
      { x: 0.2, y: 0.1, z: 0.25, warm: false },
      { x: 0.2, y: 0.1, z: 0.9, warm: false },
    ];
    const a = projectField(one, view);
    const b = projectField(one, { ...view, pointer: [1, 0] });
    const shift = (i: number) => Math.abs(b[i]!.x - a[i]!.x);
    expect(shift(0)).toBeGreaterThan(shift(1));
  });

  it('solo unas pocas partículas son naranjas: el acento se usa poco', () => {
    const warm = createField(1000, 1).filter((p) => p.warm).length;
    expect(warm).toBeGreaterThan(0);
    expect(warm).toBeLessThan(80);
  });
});
