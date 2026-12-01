import { describe, expect, it } from 'vitest';
import { horizonFrame } from './horizon';

describe('horizonFrame', () => {
  it('al empezar, el horizonte asoma apenas por abajo y muy curvo', () => {
    const f = horizonFrame(0);
    expect(f.rise).toBe(0);
    expect(f.bend).toBe(1);
    expect(f.text).toBe(0);
  });
  it('sube con el scroll hasta cubrir la pantalla y se aplana', () => {
    const mid = horizonFrame(0.5);
    expect(mid.rise).toBeGreaterThan(0.4);
    expect(mid.rise).toBeLessThan(1);
    expect(mid.bend).toBeLessThan(1);
    const end = horizonFrame(1);
    expect(end.rise).toBe(1);
    expect(end.bend).toBe(0);
  });
  it('el texto aparece cuando el suelo claro ya ocupa la mitad', () => {
    expect(horizonFrame(0.3).text).toBe(0);
    expect(horizonFrame(0.95).text).toBe(1);
  });
});
