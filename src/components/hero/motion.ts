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
