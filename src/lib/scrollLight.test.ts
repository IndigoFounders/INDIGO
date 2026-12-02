import { describe, expect, it } from 'vitest';
import { lightLevel, sectionProgress, timelineFill } from './scrollLight';

describe('lightLevel', () => {
  it('todo apagado al inicio y todo encendido al final', () => {
    for (let i = 0; i < 5; i++) {
      expect(lightLevel(i, 5, 0)).toBe(0);
      expect(lightLevel(i, 5, 1)).toBe(1);
    }
  });

  it('se enciende en orden: los primeros antes que los últimos', () => {
    const levels = [0, 1, 2, 3, 4].map((i) => lightLevel(i, 5, 0.5));
    expect(levels).toEqual([...levels].sort((a, b) => b - a));
    expect(levels[0]).toBe(1);
    expect(levels[4]).toBe(0);
  });

  it('limita el progreso fuera de 0..1', () => {
    expect(lightLevel(0, 3, -2)).toBe(0);
    expect(lightLevel(2, 3, 4)).toBe(1);
  });
});

describe('sectionProgress', () => {
  it('va de 0 cuando la sección entra por abajo a 1 cuando su final pasa el centro', () => {
    const viewport = 1000;
    expect(sectionProgress({ top: 1000, height: 600 }, viewport)).toBe(0);
    expect(sectionProgress({ top: 500 - 600, height: 600 }, viewport)).toBe(1);
    const mid = sectionProgress({ top: 450, height: 600 }, viewport);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
  });
});

describe('timelineFill', () => {
  it('en vertical la línea llega justo hasta la línea de lectura (60 % de la ventana)', () => {
    // La lista empieza más abajo de la línea de lectura: nada lleno.
    expect(timelineFill({ top: 700, height: 2000 }, 1000, 'vertical')).toBe(0);
    // Su inicio cruzó la lectura por 200 px de 2000: 10 %.
    expect(timelineFill({ top: 400, height: 2000 }, 1000, 'vertical')).toBeCloseTo(0.1);
    expect(timelineFill({ top: -1800, height: 2000 }, 1000, 'vertical')).toBe(1);
  });
  it('en horizontal se llena mientras la fila sube del 85 % al 40 % de la ventana', () => {
    expect(timelineFill({ top: 900, height: 400 }, 1000, 'horizontal')).toBe(0);
    expect(timelineFill({ top: 625, height: 400 }, 1000, 'horizontal')).toBeCloseTo(0.5);
    expect(timelineFill({ top: 300, height: 400 }, 1000, 'horizontal')).toBe(1);
  });
});
