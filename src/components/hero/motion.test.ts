import { describe, expect, it } from 'vitest';
import { damp, sceneMode } from './motion';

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
