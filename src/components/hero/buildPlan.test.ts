import { describe, expect, it } from 'vitest';
import { BUILD_DURATION, explodeOffset, pieceProgress, pieces } from './buildPlan';

describe('plan de construcción', () => {
  it('arma una interfaz reconocible: ventana, barra, bloque principal, tarjetas, gráfico, botón y teléfono', () => {
    const kinds = new Set(pieces.map((p) => p.kind));
    for (const kind of ['window', 'nav', 'hero', 'card', 'bar', 'button', 'phone']) {
      expect(kinds, kind).toContain(kind);
    }
  });

  it('el botón es la única pieza con el color de acento', () => {
    expect(pieces.filter((p) => p.accent).map((p) => p.kind)).toEqual(['button']);
  });

  it('las piezas empiezan en orden de capas: de la base hacia arriba', () => {
    const starts = pieces.map((p) => p.start);
    expect(starts).toEqual([...starts].sort((a, b) => a - b));
    const layers = pieces.map((p) => p.layer);
    expect(layers).toEqual([...layers].sort((a, b) => a - b));
  });

  it('cada pieza tiene ids únicos y medidas positivas', () => {
    expect(new Set(pieces.map((p) => p.id)).size).toBe(pieces.length);
    for (const p of pieces) for (const v of p.size) expect(v).toBeGreaterThan(0);
  });

  it('todo termina de construirse dentro de la duración total', () => {
    for (const p of pieces)
      expect(pieceProgress(p, BUILD_DURATION)).toEqual({ outline: 1, rise: 1, solid: 1 });
  });

  it('antes de su turno una pieza no existe', () => {
    const last = pieces.at(-1)!;
    expect(pieceProgress(last, last.start - 0.01)).toEqual({ outline: 0, rise: 0, solid: 0 });
  });

  it('primero se dibuja el contorno, después sube y al final se vuelve sólida', () => {
    const p = pieces[3]!;
    const early = pieceProgress(p, p.start + 0.15);
    expect(early.outline).toBeGreaterThan(0);
    expect(early.solid).toBe(0);
    const mid = pieceProgress(p, p.start + 0.6);
    expect(mid.outline).toBe(1);
    expect(mid.rise).toBeGreaterThan(early.rise);
  });

  it('el progreso nunca retrocede', () => {
    const p = pieces[5]!;
    let prev = { outline: 0, rise: 0, solid: 0 };
    for (let t = 0; t <= BUILD_DURATION; t += 0.05) {
      const now = pieceProgress(p, t);
      expect(now.outline).toBeGreaterThanOrEqual(prev.outline);
      expect(now.rise).toBeGreaterThanOrEqual(prev.rise);
      expect(now.solid).toBeGreaterThanOrEqual(prev.solid);
      prev = now;
    }
  });
});

describe('vista explotada con el scroll', () => {
  it('arriba del todo las capas están juntas', () => {
    expect(explodeOffset(3, 0)).toBe(0);
  });
  it('al bajar, las capas superiores se separan más', () => {
    expect(explodeOffset(3, 1)).toBeGreaterThan(explodeOffset(1, 1));
    expect(explodeOffset(0, 1)).toBe(0);
  });
  it('limita el scroll a 0..1', () => {
    expect(explodeOffset(2, 9)).toBe(explodeOffset(2, 1));
    expect(explodeOffset(2, -3)).toBe(0);
  });
});
