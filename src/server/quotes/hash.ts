// Huella de códigos y direcciones IP: HMAC-SHA256 con una clave secreta del servidor, para que la
// base nunca guarde el código en claro ni la IP de nadie.
import { createHmac } from 'node:crypto';

export const createHasher = (secret: string) => (value: string) =>
  createHmac('sha256', secret).update(value).digest('hex');
