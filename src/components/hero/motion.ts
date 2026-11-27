/** Movimiento de la escena del hero, en funciones puras para poder probarlo. */

export type SceneMode = 'poster' | 'still' | 'animated';

export function sceneMode({
  webgl,
  reducedMotion,
}: {
  webgl: boolean;
  reducedMotion: boolean;
}): SceneMode {
  if (!webgl) return 'poster';
  return reducedMotion ? 'still' : 'animated';
}

/** Suavizado exponencial independiente de los fps. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt);
}

/** Avance de la intro (gotas que se funden en el logo): 0 hasta 0,3 s, 1 a los 2,7 s. */
export function introProgress(time: number): number {
  return Math.min(1, Math.max(0, (time - 0.3) / 2.4));
}

/**
 * Resolución adaptable del cristal: baja si el cuadro medio pasa de 22 ms, sube despacio si
 * queda por debajo de 14 ms. Así el shader se mantiene fluido en GPU modestas.
 */
export function adaptScale(scale: number, avgFrameMs: number, cap: number): number {
  if (avgFrameMs > 22) return Math.max(0.6, scale - 0.15);
  if (avgFrameMs < 14) return Math.min(cap, scale + 0.05);
  return scale;
}

/** Posición del cursor en -1..1 dentro de una caja. */
export function pointerTarget(
  clientX: number,
  clientY: number,
  box: { left: number; top: number; width: number; height: number },
): [number, number] {
  return [((clientX - box.left) / box.width) * 2 - 1, ((clientY - box.top) / box.height) * 2 - 1];
}

/** Color sRGB 0–255 a lineal 0–1, como lo espera el shader. */
export function toLinear(rgb: readonly [number, number, number]): [number, number, number] {
  return [rgb[0], rgb[1], rgb[2]].map((v) => Math.pow(v / 255, 2.2)) as [number, number, number];
}
