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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export interface PoseInput {
  /** Cursor normalizado de −1 a 1 (centro = 0). */
  pointerX: number;
  pointerY: number;
  /** Progreso del scroll a lo largo del hero, de 0 a 1. */
  scroll: number;
  /** Segundos desde el inicio, para la respiración lenta. */
  time: number;
}

export interface Pose {
  rotationX: number;
  rotationY: number;
  cameraZ: number;
}

const MAX_TILT = 0.35;

export function targetPose({ pointerX, pointerY, scroll, time }: PoseInput): Pose {
  const s = clamp(scroll, 0, 1);
  const breathe = Math.sin(time * 0.35) * 0.12;
  return {
    rotationX: clamp(-pointerY * 0.25, -MAX_TILT, MAX_TILT),
    rotationY: clamp(pointerX * 0.3, -MAX_TILT, MAX_TILT) + breathe + s * 0.6,
    cameraZ: 9 - s * 2.5,
  };
}

/** Suavizado exponencial independiente de los fps. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  return target + (current - target) * Math.exp(-lambda * dt);
}
