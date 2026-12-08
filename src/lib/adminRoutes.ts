// Qué rutas son del panel y cuáles se pueden abrir sin sesión.
const pattern = /^\/(es|en)\/admin(?:\/(.*))?$/;
const open = new Set(['ingresar', 'callback']);

export function adminRoute(pathname: string): { locale: 'es' | 'en'; public: boolean } | null {
  const match = pattern.exec(pathname.replace(/\/+$/, ''));
  if (!match) return null;
  const first = (match[2] ?? '').split('/')[0] ?? '';
  return { locale: match[1] as 'es' | 'en', public: open.has(first) };
}
