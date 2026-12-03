/**
 * Ola de puntos en perspectiva del hero. Se dibuja en un canvas 2D que el cristal del logo usa
 * además como fondo refractado. La geometría vive aquí, en funciones puras, para probarla.
 */

export type RGB = [number, number, number];

export interface WaveDot {
  x: number;
  y: number;
  size: number;
  alpha: number;
  /** 0 → color base, 1 → acento (cerca del cursor o en la onda de señal). */
  warm: number;
  /** Brillo índigo de fondo: bandas suaves que recorren la ola aunque nadie la toque. */
  tint: number;
  row: number;
}

interface WaveInput {
  width: number;
  height: number;
  time: number;
  /** Cursor en píxeles del lienzo, o null si no está sobre el hero. */
  pointer: { x: number; y: number } | null;
  dpr: number;
  /**
   * Fase (0..1) de la onda de señal que sale del logo y recorre el mar, o null sin onda.
   * Es el «pulso» índigo que hace sentir vivo al hero aunque nadie mueva el cursor.
   */
  pulse?: number | null;
}

const COLS = 150;
const ROWS = 46;

export function waveDots({
  width: W,
  height: H,
  time,
  pointer,
  dpr,
  pulse = null,
}: WaveInput): WaveDot[] {
  const dots: WaveDot[] = [];
  const f = W * 0.55;
  const rad2 = (140 * dpr) ** 2;
  for (let j = 0; j < ROWS; j++) {
    const z = 2.2 + j * 0.62;
    const fade = Math.max(0, 1 - z / 30);
    for (let i = 0; i < COLS; i++) {
      const X = (i / (COLS - 1) - 0.5) * 34;
      const y =
        -1.6 +
        0.55 * Math.sin(X * 0.32 + time * 0.55) +
        0.45 * Math.cos(z * 0.33 - time * 0.4) +
        0.2 * Math.sin((X + z) * 0.5 + time * 0.8);
      const x = W / 2 + (X / z) * f;
      if (x < -4 || x > W + 4) continue;
      let sy = H * 0.08 - (y / z) * f * 0.9;
      let m = 0;
      if (pointer) {
        const dx = x - pointer.x;
        const dy = sy - pointer.y;
        m = Math.exp(-(dx * dx + dy * dy) / rad2);
        sy -= m * 26 * dpr;
      }
      // Onda de señal: un anillo en el plano del mar (X, z) que crece desde el frente del logo.
      let ring = 0;
      if (pulse !== null) {
        const radius = 1 + pulse * 22;
        const dist = Math.hypot(X, (z - 2.2) * 1.4);
        ring = Math.exp(-(((dist - radius) / 2.6) ** 2)) * (1 - pulse);
        sy -= ring * 10 * dpr * (4 / z);
      }
      // Bandas diagonales de índigo que avanzan despacio hacia el fondo de la ola.
      const band = 0.5 + 0.5 * Math.sin(X * 0.22 + z * 0.35 - time * 0.7);
      const tint = band ** 2;
      const alpha = Math.min(
        1,
        0.72 * fade + m * 0.25 + ring * 0.7 + tint * 0.6 * Math.max(fade, 0.35),
      );
      if (sy < 0 || sy > H || alpha <= 0) continue;
      dots.push({
        x,
        y: sy,
        size: Math.max(0.6, Math.min(2.2, 4.5 / z)) * dpr * (1 + m * 0.6 + ring * 1.3 + tint * 0.6),
        alpha,
        warm: Math.min(1, m * 0.8 + ring),
        tint,
        row: j,
      });
    }
  }
  return dots;
}

export function hexToRgb(hex: string): RGB {
  const n = parseInt(hex.replace('#', '').slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Pinta la ola en un contexto 2D, mezclando del color base al acento según `warm` y `tint`. */
export function drawWave(
  ctx: CanvasRenderingContext2D,
  dots: WaveDot[],
  base: RGB,
  accent: RGB,
): void {
  for (const d of dots) {
    const k = Math.max(d.warm, d.tint);
    const mix = (c: 0 | 1 | 2) => Math.round(base[c] + (accent[c] - base[c]) * k);
    ctx.fillStyle = `rgba(${mix(0)},${mix(1)},${mix(2)},${d.alpha.toFixed(3)})`;
    ctx.fillRect(d.x, d.y, d.size, d.size);
  }
}
