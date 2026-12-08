// Una sola base en memoria por proceso de `astro dev`, compartida por cotizador, seguimiento y
// panel. La clave de huella de desarrollo es fija para que el código de demostración funcione.
import { createHasher } from '../quotes/hash';
import { createMemoryDb, type MemoryDb } from './memoryDb';

export const devHash = createHasher('solo-desarrollo');

let db: MemoryDb | undefined;
export const getDevDb = () => (db ??= createMemoryDb({ hashCode: devHash, seedDemo: true }));
