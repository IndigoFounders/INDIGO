// Campo de partículas del hero: una superficie de puntos que respira. Todo puro para probarlo
// sin WebGL; ParticleField.svelte solo traslada estos números a la GPU.

/** Altura máxima de la superficie (suma de las amplitudes de `wave`). */
export const AMPLITUDE = 0.9;

/** Malla centrada en el origen: `cols × rows` puntos (x, 0, z) sobre un área `width × depth`. */
export function gridPositions(cols: number, rows: number, width: number, depth: number) {
  const out = new Float32Array(cols * rows * 3);
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out[i++] = (c / (cols - 1) - 0.5) * width;
      out[i++] = 0;
      out[i++] = (r / (rows - 1) - 0.5) * depth;
    }
  }
  return out;
}

/**
 * Altura de la superficie en (x, z) al tiempo t. Las crestas avanzan por la diagonal del logo
 * (pendiente 1:2): todo depende de u = x − 2z, salvo un rizo fino que se repite cada (2, 1).
 */
export function wave(x: number, z: number, t: number): number {
  const u = x - 2 * z;
  const swell = 0.5 * Math.sin(u * 0.55 - t * 0.6);
  const chop = 0.28 * Math.sin(u * 1.3 + t * 0.9);
  const ripple = 0.12 * Math.sin(Math.PI * x + t * 1.4) * Math.cos(2 * Math.PI * z);
  return swell + chop + ripple;
}

/** Elevación extra cerca del cursor (proyectado sobre el plano), con caída gaussiana. */
export function pointerLift(x: number, z: number, pointer: { x: number; z: number } | null) {
  if (!pointer) return 0;
  const d2 = (x - pointer.x) ** 2 + (z - pointer.z) ** 2;
  return 0.6 * Math.exp(-d2 / 1.2);
}
