// Sin dependencias: lo usan también las islas, sin arrastrar los diccionarios al navegador.

/** Completa las variables `{nombre}` de un texto del diccionario. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}
