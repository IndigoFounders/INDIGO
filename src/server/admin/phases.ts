// Al cambiar la fase actual de un proyecto, las fases se ordenan solas: las anteriores quedan
// listas, la actual en curso y las siguientes pendientes (las fechas no se tocan). Entregado
// cierra todo. Después se puede ajustar cada fase a mano.
import { phases, type Phase, type PhaseState } from '../tracking/ports';
import type { AdminRepo, ProjectDetail } from './ports';

export function statesFor(current: Phase): Record<Phase, PhaseState> {
  const at = phases.indexOf(current);
  return Object.fromEntries(
    phases.map((phase, i) => [
      phase,
      i < at || current === 'delivered' ? 'done' : i === at ? 'active' : 'pending',
    ]),
  ) as Record<Phase, PhaseState>;
}

export async function syncPhases(repo: AdminRepo, project: ProjectDetail, current: Phase) {
  const states = statesFor(current);
  for (const ph of project.phases) {
    if (ph.state !== states[ph.phase]) {
      await repo.updatePhase(project.id, ph.phase, {
        state: states[ph.phase],
        startsOn: ph.startsOn,
        endsOn: ph.endsOn,
      });
    }
  }
}
