# INDIGO

Sitio de INDIGO, estudio de desarrollo de software en La Paz, Bolivia.
_Ingeniería con criterio. Software con propósito._

## Requisitos

Node.js 22.23.4 o superior. Docker para Supabase local.

```sh
npm install
npm run dev            # http://localhost:4321 (redirige a /es/ o /en/)
```

## Scripts

| Comando                                                   | Qué hace                                           |
| --------------------------------------------------------- | -------------------------------------------------- |
| `npm test`                                                | Unitarias y componentes (Vitest)                   |
| `npm run test:coverage`                                   | Lo mismo con cobertura (mínimo 80 %)               |
| `npm run test:e2e`                                        | Playwright + axe; levanta el servidor solo         |
| `npm run db:start`                                        | Supabase local con las migraciones                 |
| `npm run test:integration`                                | Pruebas contra Supabase local (ver `.env.example`) |
| `npm run lint` / `npm run format:check` / `npm run check` | ESLint, Prettier, tipos de Astro                   |
| `npm run build`                                           | Tipos + build para Vercel                          |

## Estructura

```text
src/
  i18n/         Diccionarios ES/EN y utilidades de idioma
  lib/          Lógica pura (marca: colores y SVG del logo)
  components/   Componentes Astro y Svelte (con sus pruebas al lado)
  layouts/      Layout base
  pages/        /es, /en y la raíz que elige idioma
  styles/       Tokens de marca (Tailwind v4 @theme)
supabase/       Configuración local y migraciones
tests/
  e2e/          Playwright
  integration/  Supabase local
brand/legacy/   Logos de la versión anterior (no se publican; el wordmark blanco se reutiliza)
scripts/        Generador de recursos de marca
.github/        CI/CD y agentes
```

## CI/CD

| Workflow            | Cuándo                         | Qué hace                                                  |
| ------------------- | ------------------------------ | --------------------------------------------------------- |
| `ci.yml`            | Push y PR                      | Lint, formato, tipos, unitarias con cobertura, build, e2e |
| `integration.yml`   | Push y PR                      | Supabase local + pruebas de integración                   |
| `e2e-preview.yml`   | Preview de Vercel lista        | E2E contra la URL de la preview                           |
| `migrations.yml`    | Merge a `main` con migraciones | `supabase db push` a producción                           |
| `claude.yml`        | `@claude` en issues/PRs        | Agente que implementa con TDD                             |
| `claude-review.yml` | PR abierto/actualizado         | Revisión automática del PR                                |

Secretos de GitHub necesarios: `CLAUDE_CODE_OAUTH_TOKEN` (o una API key de Anthropic),
`SUPABASE_ACCESS_TOKEN`, `SUPABASE_DB_PASSWORD`, `SUPABASE_PROJECT_ID`. Vercel se conecta desde su
panel al repo (preview por PR, producción en `main`).

## Prototipos de diseño

`/es/lab/a`, `/es/lab/b` y `/es/lab/c` (también en `/en/`) muestran tres direcciones del hero. No
se enlazan ni se indexan; se eliminan cuando se elija una.
