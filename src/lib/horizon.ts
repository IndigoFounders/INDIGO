// Horizonte entre lo oscuro y lo claro: un suelo curvo con borde de luz que sube con el scroll,
// se aplana al llegar y deja ver un texto. Puro, sin DOM.

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** `rise`: cuánto subió el suelo (0..1); `bend`: curvatura (1 muy curvo, 0 plano); `text`. */
export function horizonFrame(progress: number): { rise: number; bend: number; text: number } {
  const p = clamp01(progress);
  const q = clamp01(p / 0.9);
  const rise = 1 - (1 - q) ** 2;
  return { rise, bend: 1 - rise, text: clamp01((p - 0.7) / 0.25) };
}
