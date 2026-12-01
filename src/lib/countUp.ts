// Cifras que cuentan desde cero al entrar en pantalla. Puro, sin DOM.

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Texto de la cifra `target` (p. ej. «06») cuando la cuenta va en `progress` (0..1). */
export function countLabel(target: string, progress: number): string {
  const p = Math.min(1, Math.max(0, progress));
  const value = Math.round(Number(target) * easeOut(p));
  return String(value).padStart(target.length, '0');
}
