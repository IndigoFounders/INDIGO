import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { brand, indigo } from '../lib/brand';

// El único color de la marca: índigo espectral, el índigo del arcoíris de Newton. Vive en tres
// pasos porque ningún índigo oscuro se lee sobre negro: luz para lo oscuro, base para lo claro y
// profundo para superficies teñidas.
const css = readFileSync(join(import.meta.dirname, 'global.css'), 'utf8');

const channel = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const rgb = (hex: string) => [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16)));
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};
/** Tono en OKLCH, en grados. */
const hue = (hex: string) => {
  const [r, g, b] = rgb(hex) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
};
const token = (name: string) =>
  css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6});`, 'i'))?.[1];

describe('índigo espectral', () => {
  it('es el índigo de Newton: #4000ff', () => {
    expect(indigo.base).toBe('#4000ff');
  });

  it('los tokens de global.css coinciden con la marca', () => {
    expect(token('indigo')).toBe(indigo.base);
    expect(token('indigo-light')).toBe(indigo.light);
    expect(token('indigo-deep')).toBe(indigo.deep);
  });

  it('los tres pasos son el mismo índigo azul violeta, no un morado (tono 255°–285°)', () => {
    for (const hex of Object.values(indigo)) {
      expect(hue(hex)).toBeGreaterThan(255);
      expect(hue(hex)).toBeLessThan(285);
    }
  });

  it('cumple WCAG AA donde se usa cada paso', () => {
    const paper = token('paper')!;
    expect(contrast(indigo.light, brand.ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(indigo.base, paper)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(brand.text, indigo.base)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(brand.text, indigo.deep)).toBeGreaterThanOrEqual(4.5);
  });
});
