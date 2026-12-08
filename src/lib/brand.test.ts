import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { accent, brand, brandAngleDeg, iconSvg, indigo, markSvg, palettes } from './brand';

const hexes = (svg: string) => [...svg.matchAll(/#[0-9a-f]{6}/gi)].map((m) => m[0].toLowerCase());
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

describe('marca', () => {
  it('el ángulo de marca sale de la pendiente 1:2 de los planos del logo', () => {
    expect(brandAngleDeg).toBeCloseTo(26.565, 3);
  });

  it.each(Object.entries(palettes))(
    'la paleta %s va de la más clara a la más oscura',
    (_, shades) => {
      const values = shades.map(luminance);
      expect(values).toEqual([...values].sort((a, b) => b - a));
    },
  );

  it('el acento de la interfaz coincide con el token --color-accent', () => {
    const css = readFileSync(join(import.meta.dirname, '../styles/global.css'), 'utf8');
    expect(css).toContain(`--color-accent: ${accent};`);
  });
});

describe('markSvg', () => {
  it('dibuja el "i" de tres planos solo con colores de la paleta activa', () => {
    const svg = markSvg();
    expect(svg).toMatch(/^<svg [^>]*viewBox="8 4 158 359"/);
    expect(svg.match(/<path /g)).toHaveLength(2);
    const palette = Object.values(brand);
    for (const hex of hexes(svg)) expect(palette).toContain(hex);
  });

  it('la cara iluminada queda blanca y la cara en sombra es índigo espectral', () => {
    const svg = markSvg();
    expect(svg).toContain(`stop-color="${brand.highlight}"`);
    expect(brand.highlight).toBe('#ffffff');
    expect(svg).toContain(`stop-color="${indigo.base}"`);
    expect(svg).toContain(`stop-color="${indigo.deep}"`);
  });

  it('versión «Eléctrico»: la cara iluminada termina en índigo luz', () => {
    expect(markSvg()).toContain(`stop-color="${indigo.light}"`);
  });

  it('usa ids únicos por prefijo para poder repetir el logo en una página', () => {
    expect(markSvg({ idPrefix: 'a' })).toContain('id="a-dot"');
    expect(markSvg({ idPrefix: 'b' })).toContain('url(#b-dot)');
  });

  it('incluye un título accesible cuando se pide', () => {
    expect(markSvg({ title: 'INDIGO' })).toContain('<title>INDIGO</title>');
    expect(markSvg()).toContain('aria-hidden="true"');
  });
});

describe('iconSvg', () => {
  it('pone el logo sobre un cuadrado redondeado negro', () => {
    const svg = iconSvg();
    expect(svg).toMatch(/viewBox="0 0 512 512"/);
    expect(svg).toContain(`fill="${brand.ink}"`);
    expect(svg).toContain('rx="112"');
  });
});

describe('texto de marca', () => {
  it('el blanco cálido de la marca coincide con el token --color-text', () => {
    const css = readFileSync(join(import.meta.dirname, '../styles/global.css'), 'utf8');
    expect(css).toContain(`--color-text: ${brand.text};`);
  });
});
