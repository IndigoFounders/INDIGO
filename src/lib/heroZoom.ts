// Zoom de salida del hero: mientras su escenario fijo se recorre, el hero se aleja hasta quedar
// como una pantalla más pequeña. Puro, sin DOM.

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Avance (0..1) de un escenario `position: sticky`: cuánto de su recorrido extra ya pasó. */
export function stickyProgress(rect: { top: number; height: number }, viewport: number): number {
  const travel = rect.height - viewport;
  if (travel <= 0) return 0;
  return clamp01(-rect.top / travel);
}

const END_SCALE = 0.34;
const END_RADIUS = 18;

// La escala se completa en el primer 85 % del recorrido; el resto queda quieto para leer.
const ZOOM_SPAN = 0.85;

/** Escala y radio del hero para un avance dado, con salida suave (ease-out cúbica). */
export function zoomFrame(progress: number): { scale: number; radius: number } {
  const p = clamp01(progress / ZOOM_SPAN);
  const e = 1 - (1 - p) ** 3;
  return { scale: 1 - (1 - END_SCALE) * e, radius: END_RADIUS * e };
}

/**
 * Palabras a los lados del hero alejado («split expand» al revés): aparecen desde el 35 % del
 * recorrido y se abren desde afuera. `shift` va de 1 (lejos) a 0 (en su sitio).
 */
export function splitWords(progress: number): { opacity: number; shift: number } {
  const t = clamp01((clamp01(progress) - 0.35) / 0.45);
  const e = 1 - (1 - t) ** 3;
  return { opacity: t, shift: 1 - e };
}
