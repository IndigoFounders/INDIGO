/**
 * Campo de partículas de fondo de toda la página: un volumen 3D que la cámara atraviesa al hacer
 * scroll y que se inclina con el cursor. Funciones puras para poder probarlas; el dibujo vive en
 * components/AmbientField.svelte.
 */

export interface FieldPoint {
  x: number;
  y: number;
  /** Profundidad inicial, 0 (cámara) → 1 (fondo). */
  z: number;
  /** Las pocas partículas en el naranja de la marca. */
  warm: boolean;
}

export interface FieldDot {
  x: number;
  y: number;
  size: number;
  alpha: number;
  depth: number;
  warm: boolean;
}

export interface FieldView {
  width: number;
  height: number;
  /** Píxeles de scroll de la página. */
  scroll: number;
  /** Segundos: deriva lenta hacia la cámara aunque nadie haga scroll. */
  time: number;
  /** Cursor suavizado, -1..1. */
  pointer: [number, number];
  dpr: number;
}

/** Generador pseudoaleatorio determinista (mulberry32). */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createField(count: number, seed: number): FieldPoint[] {
  const r = rng(seed);
  return Array.from({ length: count }, () => ({
    x: r() * 2 - 1,
    y: r() * 2 - 1,
    z: 0.02 + r() * 0.98,
    warm: r() < 0.035,
  }));
}

const NEAR = 0.06;
// Cuánto avanza la cámara por píxel de scroll y por segundo (en unidades de profundidad).
const SCROLL_SPEED = 0.00028;
const DRIFT = 0.012;
const PARALLAX = 0.09;

export function projectField(points: FieldPoint[], v: FieldView): FieldDot[] {
  const { width: W, height: H, dpr } = v;
  const f = Math.max(W, H) * 0.42;
  const travel = v.scroll * SCROLL_SPEED + v.time * DRIFT;
  const dots: FieldDot[] = [];
  for (const p of points) {
    // La profundidad da la vuelta: lo que pasa la cámara reaparece al fondo.
    let z = (p.z - travel) % 1;
    if (z < 0) z += 1;
    const depth = NEAR + z * (1 - NEAR);
    const near = 1 - z;
    const px = p.x * 1.6 - v.pointer[0] * PARALLAX * near;
    const py = p.y - v.pointer[1] * PARALLAX * near;
    const x = W / 2 + (px / depth) * f * 0.5;
    const y = H / 2 + (py / depth) * f * 0.5;
    if (x < 0 || x > W || y < 0 || y > H) continue;
    // Aparece suave en el fondo y se desvanece justo antes de tocar la cámara.
    const fadeIn = Math.min(1, (1 - z) / 0.25);
    const fadeOut = Math.min(1, z / 0.12);
    const alpha = Math.min(1, (0.18 + 0.62 * near) * fadeIn * fadeOut);
    if (alpha <= 0.01) continue;
    dots.push({
      x,
      y,
      size: Math.min(4, 0.8 + 1.1 / (depth * 3.5)) * dpr,
      alpha,
      depth: z,
      warm: p.warm,
    });
  }
  return dots;
}
