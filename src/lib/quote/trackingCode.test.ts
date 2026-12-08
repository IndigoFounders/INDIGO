import { describe, expect, it } from 'vitest';
import { codeAlphabet, generateCode, normalizeCode } from './trackingCode';

describe('generateCode', () => {
  it('tiene la forma IND-XXXX-XXXX con el alfabeto Crockford', () => {
    for (let i = 0; i < 200; i++) {
      expect(generateCode()).toMatch(/^IND-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    }
  });

  it('no usa letras que se confunden (I, L, O, U)', () => {
    expect(codeAlphabet).toHaveLength(32);
    expect(codeAlphabet).not.toMatch(/[ILOU]/);
  });

  it('usa la fuente de azar que recibe (40 bits, 5 por carácter)', () => {
    const zeros = (bytes: Uint8Array) => bytes.fill(0);
    expect(generateCode(zeros)).toBe('IND-0000-0000');
    const ones = (bytes: Uint8Array) => bytes.fill(255);
    expect(generateCode(ones)).toBe('IND-ZZZZ-ZZZZ');
  });

  it('casi nunca repite', () => {
    const codes = new Set(Array.from({ length: 5000 }, () => generateCode()));
    expect(codes.size).toBe(5000);
  });
});

describe('normalizeCode', () => {
  it('acepta minúsculas, espacios y sin guiones', () => {
    expect(normalizeCode(' ind-7k3m-q9xa ')).toBe('IND-7K3M-Q9XA');
    expect(normalizeCode('IND7K3MQ9XA')).toBe('IND-7K3M-Q9XA');
    expect(normalizeCode('7K3M Q9XA')).toBe('IND-7K3M-Q9XA');
  });

  it('corrige las letras que se confunden con números', () => {
    expect(normalizeCode('IND-O0IL-1234')).toBe('IND-0011-1234');
  });

  it('rechaza lo que no puede ser un código', () => {
    expect(normalizeCode('')).toBeNull();
    expect(normalizeCode('IND-123')).toBeNull();
    expect(normalizeCode('IND-ABCD-EFGU')).toBeNull();
    expect(normalizeCode('hola mundo 12')).toBeNull();
  });
});
