/**
 * "Construcción en vivo": una interfaz que se arma sola en 3D, de la base hacia arriba.
 * Cada pieza primero dibuja su contorno (el plano), luego sube a su lugar y al final se vuelve
 * sólida (el producto). Todo en funciones puras para poder probarlo.
 */

export type PieceKind = 'window' | 'nav' | 'hero' | 'card' | 'bar' | 'button' | 'phone';
type Vec3 = [number, number, number];

export interface Piece {
  id: string;
  kind: PieceKind;
  /** Centro de la pieza ya construida. */
  position: Vec3;
  size: Vec3;
  /** Capa para la vista explotada (0 = base). */
  layer: number;
  /** Segundo en que empieza a construirse. */
  start: number;
  accent?: boolean;
}

const BASE_TOP = 0.12;
const on = (height: number, below = BASE_TOP) => below + height / 2;

export const pieces: Piece[] = [
  {
    id: 'window',
    kind: 'window',
    position: [0, BASE_TOP / 2, 0],
    size: [6, BASE_TOP, 4],
    layer: 0,
    start: 0.2,
  },
  {
    id: 'nav',
    kind: 'nav',
    position: [0, on(0.08), -1.6],
    size: [5.6, 0.08, 0.45],
    layer: 1,
    start: 0.9,
  },
  {
    id: 'hero',
    kind: 'hero',
    position: [-1, on(0.1), -0.35],
    size: [3.6, 0.1, 1.6],
    layer: 1,
    start: 1.2,
  },
  {
    id: 'card-1',
    kind: 'card',
    position: [-1.95, on(0.1), 1.25],
    size: [1.7, 0.1, 1],
    layer: 1,
    start: 1.5,
  },
  {
    id: 'card-2',
    kind: 'card',
    position: [0, on(0.1), 1.25],
    size: [1.7, 0.1, 1],
    layer: 1,
    start: 1.7,
  },
  {
    id: 'card-3',
    kind: 'card',
    position: [1.95, on(0.1), 1.25],
    size: [1.7, 0.1, 1],
    layer: 1,
    start: 1.9,
  },
  ...[0.45, 0.85, 0.6, 1.15].map((height, i): Piece => ({
    id: `bar-${i + 1}`,
    kind: 'bar',
    position: [1.4 + i * 0.42, on(height), -0.35],
    size: [0.28, height, 0.28],
    layer: 2,
    start: 2.4 + i * 0.15,
  })),
  {
    id: 'button',
    kind: 'button',
    position: [-1.85, on(0.12, BASE_TOP + 0.1), 0.05],
    size: [1.1, 0.12, 0.36],
    layer: 2,
    start: 3.2,
    accent: true,
  },
  {
    id: 'phone',
    kind: 'phone',
    position: [4.3, on(2.6, 0), 0.7],
    size: [1.3, 2.6, 0.12],
    layer: 3,
    start: 3.6,
  },
];

const PIECE_DURATION = 1.2;
// Un respiro corto al final para que la última pieza quede completa.
export const BUILD_DURATION = Math.max(...pieces.map((p) => p.start)) + PIECE_DURATION + 0.1;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOutCubic = (v: number) => 1 - (1 - v) ** 3;

export interface Progress {
  /** Cuánto del contorno está dibujado. */
  outline: number;
  /** Cuánto subió hasta su lugar (0 = abajo, 1 = en su sitio). */
  rise: number;
  /** Opacidad del material sólido. */
  solid: number;
}

export function pieceProgress(piece: Piece, time: number): Progress {
  const u = (time - piece.start) / PIECE_DURATION;
  return {
    outline: clamp01(u / 0.35),
    rise: easeOutCubic(clamp01((u - 0.2) / 0.6)),
    solid: clamp01((u - 0.55) / 0.45),
  };
}

/** Separación vertical de cada capa al hacer scroll, como un plano explotado. */
export function explodeOffset(layer: number, scroll: number): number {
  return layer * 0.6 * clamp01(scroll);
}
