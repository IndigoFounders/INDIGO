// Código nuevo para un proyecto: solo guardamos el hash, así que «reenviar» el código es generar
// otro. El anterior deja de funcionar al instante; el nuevo se envía al cliente y se muestra una vez.
import { generateCode } from '../../lib/quote/trackingCode';
import { newCodeEmail } from '../quotes/emails';
import type { Mailer } from '../quotes/ports';
import type { AdminRepo } from './ports';

export interface RegenerateDeps {
  repo: AdminRepo;
  mailer: Mailer;
  hashCode: (code: string) => string;
  newCode?: () => string;
  siteUrl: string;
}

export type RegenerateResult = { ok: true; code: string; emailed: boolean } | { ok: false };

export async function regenerateCode(
  projectId: string,
  deps: RegenerateDeps,
): Promise<RegenerateResult> {
  const project = await deps.repo.getProject(projectId);
  if (!project) return { ok: false };
  const code = (deps.newCode ?? (() => generateCode()))();
  await deps.repo.setCodeHash(projectId, deps.hashCode(code));

  let emailed = false;
  if (project.client) {
    try {
      await deps.mailer.send(newCodeEmail(project.client, code, deps.siteUrl));
      emailed = true;
    } catch (error) {
      console.error('No se pudo enviar el código nuevo', error);
    }
  }
  return { ok: true, code, emailed };
}
