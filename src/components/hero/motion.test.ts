import { describe, expect, it } from 'vitest';
import {
  adaptScale,
  damp,
  introProgress,
  pointerTarget,
  pulsePhase,
  sceneMode,
  toLinear,
} from './motion';

describe('sceneMode', () => {
  it('sin WebGL muestra la imagen fija', () => {
    expect(sceneMode({ webgl: false, reducedMotion: false })).toBe('poster');
  });
  it('con movimiento reducido dibuja la escena una vez, sin animar', () => {
    expect(sceneMode({ webgl: true, reducedMotion: true })).toBe('still');
  });
  it('en el caso normal anima', () => {
    expect(sceneMode({ webgl: true, reducedMotion: false })).toBe('animated');
  });
});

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

describe('introProgress', () => {
  it('las gotas empiezan a fundirse tras una pausa breve y forman el logo en unos 2,7 s', () => {
    expect(introProgress(0)).toBe(0);
    expect(introProgress(0.3)).toBe(0);
    expect(introProgress(1.5)).toBeGreaterThan(0);
    expect(introProgress(1.5)).toBeLessThan(1);
    expect(introProgress(2.7)).toBe(1);
    expect(introProgress(60)).toBe(1);
  });
});

describe('adaptScale', () => {
  it('baja la resolución cuando los cuadros tardan, sin bajar de 0,6', () => {
    expect(adaptScale(1.25, 30, 2)).toBeCloseTo(1.1);
    expect(adaptScale(0.6, 30, 2)).toBe(0.6);
  });
  it('la sube poco a poco cuando sobra tiempo, hasta el tope', () => {
    expect(adaptScale(1, 10, 1.6)).toBeCloseTo(1.05);
    expect(adaptScale(1.6, 10, 1.6)).toBe(1.6);
  });
  it('la deja igual en el rango cómodo', () => {
    expect(adaptScale(1.2, 18, 2)).toBe(1.2);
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

describe('toLinear', () => {
  it('pasa un color sRGB 0–255 a lineal 0–1 para el shader', () => {
    const [r, g, b] = toLinear([255, 0, 128]);
    expect(r).toBeCloseTo(1);
    expect(g).toBe(0);
    expect(b).toBeCloseTo(Math.pow(128 / 255, 2.2));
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
