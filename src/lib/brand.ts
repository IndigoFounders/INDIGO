/**
 * Marca INDIGO 2.0: el "i" isométrico de tres planos, ahora en dorado sobre negro.
 * La geometría es la del logo original; solo cambian los colores.
 */

/** Pendiente de los planos del logo (sube 1 por cada 2): la firma del sistema visual. */
export const brandAngleDeg = (Math.atan(1 / 2) * 180) / Math.PI;

export const gold = {
  ink: '#050505',
  highlight: '#f6dc9a',
  light: '#e8bf62',
  base: '#d4a447',
  mid: '#a8792a',
  deep: '#4a3410',
  shadow: '#1c1406',
} as const;

const DOT =
  'M50 67Q50 54 61.63 48.19L136.53 10.74Q141 8.5 141 13.5L141 58.5Q141 71.5 129.37 77.31L54.47 114.76Q50 117 50 112Z';
const BODY =
  'M12 196Q12 181 25.42 174.29L156.63 108.68Q162 106 162 112L162 269Q162 284 148.58 290.71L17.37 356.32Q12 359 12 353Z';

interface MarkOptions {
  idPrefix?: string;
  title?: string;
}

function markInner(p: string): string {
  return [
    '<defs>',
    `<linearGradient id="${p}-dot" x1="0" y1="8" x2="0" y2="117" gradientUnits="userSpaceOnUse"><stop stop-color="${gold.highlight}"/><stop offset="1" stop-color="${gold.light}"/></linearGradient>`,
    `<linearGradient id="${p}-right" x1="0" y1="106" x2="0" y2="330" gradientUnits="userSpaceOnUse"><stop stop-color="${gold.light}"/><stop offset="1" stop-color="${gold.base}"/></linearGradient>`,
    `<linearGradient id="${p}-left" x1="0" y1="140" x2="0" y2="359" gradientUnits="userSpaceOnUse"><stop stop-color="${gold.mid}"/><stop offset=".55" stop-color="${gold.deep}"/><stop offset="1" stop-color="${gold.shadow}"/></linearGradient>`,
    `<clipPath id="${p}-body"><path d="${BODY}"/></clipPath>`,
    '</defs>',
    `<path d="${DOT}" fill="url(#${p}-dot)"/>`,
    `<g clip-path="url(#${p}-body)"><rect x="0" y="100" width="180" height="270" fill="url(#${p}-right)"/><rect x="0" y="100" width="87" height="270" fill="url(#${p}-left)"/></g>`,
  ].join('');
}

export function markSvg({ idPrefix = 'i', title }: MarkOptions = {}): string {
  const a11y = title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"';
  const titleTag = title ? `<title>${title}</title>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 4 158 359" fill="none" ${a11y}>${titleTag}${markInner(idPrefix)}</svg>`;
}

/** Ícono de app y favicon: el logo centrado en un cuadrado negro de esquinas redondeadas. */
export function iconSvg({ idPrefix = 'icon' }: Pick<MarkOptions, 'idPrefix'> = {}): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none"><rect width="512" height="512" rx="112" fill="${gold.ink}"/><g transform="translate(256 256) scale(1.02) translate(-87 -184)">${markInner(idPrefix)}</g></svg>`;
}
