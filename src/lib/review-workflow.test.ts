import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// La revisión automática de PRs no debe comentar en GitHub: cada comentario llega como
// notificación al correo del equipo. El resultado queda en el resumen del job.
const workflow = readFileSync(
  join(import.meta.dirname, '../../.github/workflows/claude-review.yml'),
  'utf8',
);

describe('revisión automática de PRs', () => {
  it('no tiene herramientas para comentar en el PR', () => {
    expect(workflow).not.toMatch(/inline_comment|gh pr comment|gh pr review|gh api/);
  });

  it('no pide permiso de escritura sobre PRs ni issues', () => {
    expect(workflow).not.toMatch(/pull-requests:\s*write|issues:\s*write/);
  });

  it('deja la revisión en el resumen del job', () => {
    expect(workflow).toContain('GITHUB_STEP_SUMMARY');
  });
});
