# CLAUDE.md

Las instrucciones del proyecto están en AGENTS.md (compartido con otros agentes):

@AGENTS.md

## Solo para Claude Code

- Responde en español.
- Sigue TDD siempre: muestra la prueba fallando antes de implementar.
- `astro dev` se va a segundo plano cuando lo lanza un agente: usa `npx astro dev --ignore-lock`
  si lo necesitas en primer plano, o `npx astro dev stop` para detenerlo.
- Para revisar cambios visuales, mira 390 px y 1440 px.

### Skills

Se instalan en `.claude/skills/` (no se suben a git).

| Tarea                                  | Skill                                                                 |
| -------------------------------------- | --------------------------------------------------------------------- |
| Dirección de diseño, auditoría, pulido | `impeccable`                                                          |
| Que no se vea genérico                 | `design-taste-frontend`                                               |
| Detalle de UI y sensación              | `emil-design-eng`, `apple-design`                                     |
| Animaciones                            | `animate`, `gsap-core`, `gsap-scrolltrigger`, `animation-performance` |
| Casos extremos de UI                   | `break-ui`                                                            |

```sh
npx skills add pbakaus/impeccable -a claude-code -y
npx skills add emilkowalski/skill -a claude-code -s '*' -y
npx skills add Leonxlnx/taste-skill -a claude-code -s '*' -y
npx skills add greensock/gsap-skills -a claude-code -s '*' -y
```
