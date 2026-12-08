// Código de seguimiento: IND-XXXX-XXXX con el alfabeto Crockford Base32 (sin I, L, O ni U para que
// nadie confunda letras con números). 8 caracteres de 5 bits = 40 bits de azar. En la base se guarda
// solo su hash (ver src/server/quotes/hash.ts).

export const codeAlphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

type Fill = (bytes: Uint8Array<ArrayBuffer>) => Uint8Array;
const secureFill: Fill = (bytes) => crypto.getRandomValues(bytes);

export function generateCode(fill: Fill = secureFill): string {
  const bytes = fill(new Uint8Array(5));
  let bits = 0n;
  for (const byte of bytes) bits = (bits << 8n) | BigInt(byte);
  let body = '';
  for (let shift = 35n; shift >= 0n; shift -= 5n)
    body += codeAlphabet[Number((bits >> shift) & 31n)];
  return `IND-${body.slice(0, 4)}-${body.slice(4)}`;
}

/** Lleva lo que escribió la persona a la forma canónica, o null si no puede ser un código. */
export function normalizeCode(input: string): string | null {
  let raw = input.toUpperCase().replace(/[\s-]/g, '');
  if (raw.startsWith('IND')) raw = raw.slice(3);
  raw = raw.replace(/O/g, '0').replace(/[IL]/g, '1');
  if (raw.length !== 8 || [...raw].some((c) => !codeAlphabet.includes(c))) return null;
  return `IND-${raw.slice(0, 4)}-${raw.slice(4)}`;
}
