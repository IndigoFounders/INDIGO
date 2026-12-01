/** Movimiento de la escena del hero, en funciones puras para poder probarlo. */

/** Suavizado exponencial independiente de los fps. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt);
}

/** Posición del cursor en -1..1 dentro de una caja. */
export function pointerTarget(
  clientX: number,
  clientY: number,
  box: { left: number; top: number; width: number; height: number },
): [number, number] {
  return [((clientX - box.left) / box.width) * 2 - 1, ((clientY - box.top) / box.height) * 2 - 1];
}

const PULSE_START = 2.7;
const PULSE_EVERY = 6.5;
const PULSE_LENGTH = 4.5;

/**
 * Fase (0..1) de la onda de señal que sale del logo y recorre el mar de puntos, o null entre una
 * onda y la siguiente. La primera sale cuando termina la intro.
 */
export function pulsePhase(time: number): number | null {
  if (time < PULSE_START) return null;
  const t = (time - PULSE_START) % PULSE_EVERY;
  return t <= PULSE_LENGTH ? t / PULSE_LENGTH : null;
}
