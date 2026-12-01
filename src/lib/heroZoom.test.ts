import { describe, expect, it } from 'vitest';
import { splitWords, stickyProgress, zoomFrame } from './heroZoom';

describe('stickyProgress', () => {
  it('vale 0 mientras el escenario no empezó a subir', () => {
    expect(stickyProgress({ top: 0, height: 1500 }, 1000)).toBe(0);
    expect(stickyProgress({ top: 200, height: 1500 }, 1000)).toBe(0);
  });
  it('avanza con el scroll hasta 1 cuando el escenario termina', () => {
    expect(stickyProgress({ top: -250, height: 1500 }, 1000)).toBe(0.5);
    expect(stickyProgress({ top: -500, height: 1500 }, 1000)).toBe(1);
    expect(stickyProgress({ top: -900, height: 1500 }, 1000)).toBe(1);
  });
  it('sin recorrido extra no hay zoom', () => {
    expect(stickyProgress({ top: -100, height: 1000 }, 1000)).toBe(0);
  });
});

describe('zoomFrame', () => {
  it('en reposo el hero ocupa toda la pantalla, sin esquinas', () => {
    expect(zoomFrame(0)).toEqual({ scale: 1, radius: 0 });
  });
  it('al final queda como una pantalla pequeña entre dos palabras, con esquinas redondeadas', () => {
    const end = zoomFrame(1);
    expect(end.scale).toBeCloseTo(0.34);
    expect(end.radius).toBeCloseTo(18);
  });
  it('frena suave: a mitad de camino ya recorrió más de la mitad', () => {
    expect(1 - zoomFrame(0.5).scale).toBeGreaterThan((1 - zoomFrame(1).scale) / 2);
  });
});

describe('splitWords', () => {
  it('las palabras no aparecen hasta que el hero ya se alejó un poco', () => {
    expect(splitWords(0)).toEqual({ opacity: 0, shift: 1 });
    expect(splitWords(0.3).opacity).toBe(0);
  });
  it('se abren desde los lados y quedan quietas al final', () => {
    const mid = splitWords(0.6);
    expect(mid.opacity).toBeGreaterThan(0);
    expect(mid.opacity).toBeLessThan(1);
    expect(splitWords(1)).toEqual({ opacity: 1, shift: 0 });
  });
});
