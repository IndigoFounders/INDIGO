import { describe, expect, it } from 'vitest';
import { damp, pointerTarget, pulsePhase } from './motion';

describe('damp', () => {
  it('se acerca al objetivo sin pasarse', () => {
    const next = damp(0, 10, 4, 1 / 60);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(10);
  });
  it('con un paso grande llega casi al objetivo', () => {
    expect(damp(0, 10, 4, 10)).toBeCloseTo(10, 3);
  });
});

describe('pointerTarget', () => {
  it('lleva el cursor a -1..1 dentro de la caja', () => {
    const box = { left: 100, top: 50, width: 200, height: 100 };
    expect(pointerTarget(100, 50, box)).toEqual([-1, -1]);
    expect(pointerTarget(200, 100, box)).toEqual([0, 0]);
    expect(pointerTarget(300, 150, box)).toEqual([1, 1]);
  });
});

describe('pulsePhase', () => {
  it('no hay onda durante la intro del logo', () => {
    expect(pulsePhase(0)).toBeNull();
    expect(pulsePhase(2)).toBeNull();
  });

  it('cuando el logo ya se formó, la onda sale y avanza de 0 a 1', () => {
    const a = pulsePhase(3)!;
    const b = pulsePhase(4.5)!;
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBeGreaterThan(a);
    expect(b).toBeLessThanOrEqual(1);
  });

  it('se repite con pausas entre una onda y la siguiente', () => {
    const phases = Array.from({ length: 200 }, (_, i) => pulsePhase(3 + i * 0.1));
    expect(phases.some((p) => p === null)).toBe(true);
    expect(phases.filter((p) => p !== null && p < 0.05).length).toBeGreaterThan(1);
  });
});
