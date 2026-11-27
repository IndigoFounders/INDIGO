import { Shape } from 'three';
import { describe, expect, it } from 'vitest';
import { buildMarkShapes, markBounds, markParts } from './markGeometry';

const points = (part: (typeof markParts)[number]) =>
  part.commands.flatMap((c) => (c.type === 'Q' ? [c.control, c.to] : [c.to]));

describe('geometría del "i"', () => {
  it('tiene los tres planos del logo: punto, izquierdo (sombra) y derecho (luz)', () => {
    expect(markParts.map((p) => p.name)).toEqual(['dot', 'left', 'right']);
  });

  it('los planos izquierdo y derecho comparten el corte vertical sin huecos', () => {
    const left = points(markParts[1]!).filter(([x]) => x === 87);
    const right = points(markParts[2]!).filter(([x]) => x === 87);
    expect(left.map(([, y]) => y).sort()).toEqual(right.map(([, y]) => y).sort());
  });

  it('los bordes largos suben con la pendiente 1:2 de la marca', () => {
    const [, left, right] = markParts;
    const slope = ([x1, y1]: number[], [x2, y2]: number[]) => (y2! - y1!) / (x2! - x1!);
    const leftTop = points(left!);
    const rightTop = points(right!);
    expect(slope(leftTop[1]!, leftTop[2]!)).toBeCloseTo(-0.5, 2);
    expect(slope(rightTop[0]!, rightTop[1]!)).toBeCloseTo(-0.5, 2);
  });

  it('todos los puntos caen dentro del viewBox original del logo', () => {
    for (const [x, y] of markParts.flatMap(points)) {
      expect(x).toBeGreaterThanOrEqual(8);
      expect(x).toBeLessThanOrEqual(166);
      expect(y).toBeGreaterThanOrEqual(4);
      expect(y).toBeLessThanOrEqual(363);
    }
  });

  it('calcula la caja que envuelve el logo', () => {
    expect(markBounds).toEqual({ minX: 12, maxX: 162, minY: 8.5, maxY: 359 });
  });

  it('construye formas de Three centradas en el origen y con el eje Y hacia arriba', () => {
    const shapes = buildMarkShapes();
    expect(Object.keys(shapes)).toEqual(['dot', 'left', 'right']);
    for (const shape of Object.values(shapes)) expect(shape).toBeInstanceOf(Shape);

    const dotPoints = shapes.dot.getPoints();
    const maxY = Math.max(...dotPoints.map((p) => p.y));
    // El punto está arriba: en coordenadas de Three su Y es positiva.
    expect(maxY).toBeGreaterThan(0);
    const all = Object.values(shapes).flatMap((s) => s.getPoints());
    const xs = all.map((p) => p.x);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(0, 5);
  });
});
