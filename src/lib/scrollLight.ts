// Progreso de scroll para efectos que se "encienden" al leer. Puro, sin DOM.

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Nivel de luz (0..1) del elemento `index` de `count` cuando la sección va en `progress`. */
export function lightLevel(index: number, count: number, progress: number): number {
  return clamp01(clamp01(progress) * count - index);
}

/**
 * Avance de una sección: 0 cuando su borde superior asoma por abajo de la ventana, 1 cuando su
 * borde inferior cruza el centro.
 */
export function sectionProgress(rect: { top: number; height: number }, viewport: number): number {
  return clamp01((viewport - rect.top) / (rect.height + viewport / 2));
}

/**
 * Cuánto de la línea del proceso está lleno (0..1). En vertical (móvil) llega justo hasta la
 * línea de lectura, al 60 % de la ventana, así nunca se adelanta a lo que se está leyendo. En
 * horizontal (escritorio) la fila cabe entera y se llena mientras sube del 85 % al 40 %.
 */
export function timelineFill(
  rect: { top: number; height: number },
  viewport: number,
  axis: 'vertical' | 'horizontal',
): number {
  if (axis === 'vertical') return clamp01((viewport * 0.6 - rect.top) / rect.height);
  return clamp01((viewport * 0.85 - rect.top) / (viewport * 0.45));
}
