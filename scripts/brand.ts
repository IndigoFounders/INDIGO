// Genera los recursos de marca en public/ a partir de src/lib/brand.ts.
// Uso: npm run brand
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { brand, iconSvg, markSvg } from '../src/lib/brand.ts';

const out = new URL('../public/', import.meta.url);
const wordmark = new URL('../brand/legacy/indigo-wordmark.png', import.meta.url);

await mkdir(new URL('brand/', out), { recursive: true });

const icon = Buffer.from(iconSvg());
await writeFile(new URL('favicon.svg', out), iconSvg());
await writeFile(new URL('brand/indigo-mark.svg', out), markSvg({ title: 'INDIGO' }));
await sharp(icon).resize(512, 512).png().toFile(new URL('brand/icon-512.png', out).pathname);
await sharp(icon)
  .resize(180, 180)
  .png()
  .toFile(new URL('brand/apple-touch-icon.png', out).pathname);

// Imagen para redes (1200×630): negro, un halo índigo tenue, el "i" y el wordmark blanco.
const [W, H] = [1200, 630];
const background = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="g" cx="50%" cy="38%" r="55%"><stop offset="0" stop-color="${brand.deep}" stop-opacity=".55"/><stop offset="1" stop-color="${brand.ink}" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="${brand.ink}"/><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
);
const mark = await sharp(Buffer.from(markSvg())).resize({ height: 300 }).png().toBuffer();
const markMeta = await sharp(mark).metadata();
const word = await sharp(wordmark.pathname).resize({ width: 520 }).png().toBuffer();
const wordMeta = await sharp(word).metadata();
await sharp(background)
  .composite([
    { input: mark, top: 70, left: Math.round((W - (markMeta.width ?? 0)) / 2) },
    { input: word, top: 430, left: Math.round((W - (wordMeta.width ?? 0)) / 2) },
  ])
  .png()
  .toFile(new URL('brand/og-image.png', out).pathname);

console.log('Recursos de marca generados en public/');
