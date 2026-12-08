/**
 * Marca INDIGO 2.0: el "i" isométrico de tres planos sobre negro.
 * La geometría es la del logo original; los colores salen de la paleta activa.
 */

/** Pendiente de los planos del logo (sube 1 por cada 2): la firma del sistema visual. */
export const brandAngleDeg = (Math.atan(1 / 2) * 180) / Math.PI;

/** Paletas candidatas, de la más clara a la más oscura. La activa es `brandPaletteName`. */
export const palettes = {
  mono: ['#ffffff', '#e6e6e6', '#bdbdbd', '#8a8a8a', '#3d3d3d', '#141414'],
  /** Luz blanca del Monolito y la cara en sombra en índigo espectral (base → deep → casi negro). */
  sombra: ['#ffffff', '#e6e6e6', '#bdbdbd', '#4000ff', '#2b009c', '#12003f'],
  /** «Eléctrico»: además de la sombra, la cara iluminada baja del blanco al índigo luz. */
  electrico: ['#ffffff', '#c9d2ff', '#869bff', '#4000ff', '#2b009c', '#12003f'],
  signal: ['#ffb08a', '#ff7a45', '#ff5a1f', '#c23f0e', '#5a1c05', '#200a02'],
  mint: ['#b6ffe0', '#6ff7c1', '#3cf2a8', '#1fa874', '#0b4a33', '#04190f'],
  ice: ['#c9f4ff', '#8eebff', '#5ce1ff', '#2a9cc0', '#0e4357', '#04161d'],
  silver: ['#ffffff', '#e6e8ec', '#c4c8cf', '#8d939c', '#3f434a', '#15171a'],
} as const;

export type PaletteName = keyof typeof palettes;
export const brandPaletteName: PaletteName = 'electrico';

const [highlight, light, base, mid, deep, shadow] = palettes[brandPaletteName];
export const brand = {
  ink: '#000000',
  text: '#ffffff',
  highlight,
  light,
  base,
  mid,
  deep,
  shadow,
} as const;
/**
 * El único color de la marca: índigo espectral, el índigo que Newton puso en el arcoíris entre el
 * azul y el violeta. Tres pasos porque ningún índigo oscuro se lee sobre negro: `light` para
 * texto y brillo sobre lo oscuro, `base` sobre lo claro y en botones, `deep` para superficies.
 * Deben coincidir con --color-indigo* en global.css.
 */
export const indigo = {
  light: '#869bff',
  base: '#4000ff',
  deep: '#2b009c',
} as const;

/**
 * Acento de la interfaz (debe coincidir con --color-accent en global.css). En la dirección
 * «Monolito» no hay color: el acento es el blanco más claro de la paleta.
 */
export const accent = highlight;

const DOT =
  'M50 67Q50 54 61.63 48.19L136.53 10.74Q141 8.5 141 13.5L141 58.5Q141 71.5 129.37 77.31L54.47 114.76Q50 117 50 112Z';
const BODY =
  'M12 196Q12 181 25.42 174.29L156.63 108.68Q162 106 162 112L162 269Q162 284 148.58 290.71L17.37 356.32Q12 359 12 353Z';

/** Contornos del logo (punto y cuerpo) para dibujarlo en línea. */
export const markPaths = { dot: DOT, body: BODY } as const;

interface MarkOptions {
  idPrefix?: string;
  title?: string;
}

function markInner(p: string): string {
  return [
    '<defs>',
    `<linearGradient id="${p}-dot" x1="0" y1="8" x2="0" y2="117" gradientUnits="userSpaceOnUse"><stop stop-color="${brand.highlight}"/><stop offset="1" stop-color="${brand.light}"/></linearGradient>`,
    `<linearGradient id="${p}-right" x1="0" y1="106" x2="0" y2="330" gradientUnits="userSpaceOnUse"><stop stop-color="${brand.light}"/><stop offset="1" stop-color="${brand.base}"/></linearGradient>`,
    `<linearGradient id="${p}-left" x1="0" y1="140" x2="0" y2="359" gradientUnits="userSpaceOnUse"><stop stop-color="${brand.mid}"/><stop offset=".55" stop-color="${brand.deep}"/><stop offset="1" stop-color="${brand.shadow}"/></linearGradient>`,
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
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none"><rect width="512" height="512" rx="112" fill="${brand.ink}"/><g transform="translate(256 256) scale(1.02) translate(-87 -184)">${markInner(idPrefix)}</g></svg>`;
}
