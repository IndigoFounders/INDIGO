import { describe, expect, it } from 'vitest';
import { brandAngleDeg, gold, iconSvg, markSvg } from './brand';

const hexes = (svg: string) => [...svg.matchAll(/#[0-9a-f]{6}/gi)].map((m) => m[0].toLowerCase());

const isPurple = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [
    number,
    number,
    number,
  ];
  return b > r && b > g;
};

describe('marca', () => {
  it('el ángulo de marca sale de la pendiente 1:2 de los planos del logo', () => {
    expect(brandAngleDeg).toBeCloseTo(26.565, 3);
  });

  it('la paleta dorada no tiene tonos fríos', () => {
    for (const hex of Object.values(gold)) expect(isPurple(hex), hex).toBe(false);
  });
});

describe('markSvg', () => {
  it('dibuja el "i" de tres planos solo con colores de la paleta dorada', () => {
    const svg = markSvg();
    expect(svg).toMatch(/^<svg [^>]*viewBox="8 4 158 359"/);
    expect(svg.match(/<path /g)).toHaveLength(2);
    const palette = Object.values(gold);
    for (const hex of hexes(svg)) expect(palette).toContain(hex);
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
    expect(svg).toContain(`fill="${gold.ink}"`);
    expect(svg).toContain('rx="112"');
  });
});
