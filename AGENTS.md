# INDIGO 2.0

Sitio de INDIGO, estudio de software de La Paz, Bolivia. Objetivo: que el visitante **cotice** o
**siga su proyecto con un código**. Debe sentirse premium (Apple, Tesla, Canopy) y ser difícil de
copiar. Plan completo: ver el documento «Plan INDIGO 2.0» del proyecto.

## Stack

Astro + islas de Svelte 5 · Tailwind CSS v4 · TypeScript estricto · Supabase (Postgres, Auth,
Storage) · Resend · Vercel · Vitest + Testing Library · Playwright + axe · GitHub Actions.

## Cómo trabajamos: TDD

1. **Rojo:** escribe primero la prueba que describe el comportamiento y mírala fallar.
2. **Verde:** el mínimo código que la pasa.
3. **Refactor:** limpia con las pruebas en verde.

- Cada funcionalidad es una rebanada vertical (pantalla → servidor → base) con sus pruebas.
- Un bug se arregla escribiendo antes la prueba que lo reproduce.
- Prueba comportamiento observable, no detalles internos. Consulta por rol y nombre accesible.
- Servicios externos detrás de interfaces propias (`Mailer`, `CodeStore`…) para usar dobles.
  Resend y Supabase de producción nunca se llaman desde pruebas.
- Ningún PR sin pruebas del cambio. No se saltan ni se desactivan pruebas para pasar CI.

| Nivel                        | Dónde                                | Comando                                         |
| ---------------------------- | ------------------------------------ | ----------------------------------------------- |
| Unitarias y componentes      | `src/**/*.test.ts` (junto al código) | `npm test`                                      |
| Integración (Supabase local) | `tests/integration/`                 | `npm run db:start` y `npm run test:integration` |
| End-to-end + accesibilidad   | `tests/e2e/`                         | `npm run test:e2e`                              |

## Reglas del proyecto

- **Bilingüe:** todo texto visible vive en `src/i18n/dictionaries.ts`, en `es` y `en`. Una prueba
  falla si las claves no coinciden. Rutas siempre con prefijo (`/es/...`, `/en/...`); usa
  `localizedPath`.
- **Marca:** el dorado vive **solo en el logo** y en su escena 3D del hero; la interfaz (botones,
  textos, acentos, foco) es blanco y negro con vidrio neutro. Una prueba
  (`src/lib/brand-usage.test.ts`) falla si aparece dorado fuera de esos archivos. La firma visual
  es el ángulo del logo (`--brand-angle`, pendiente 1:2). Nada de morado, laptops 3D ni Inter.
- **Hero cinemático:** `src/components/hero/` — el "i" en 3D (Three.js) a pantalla completa con una
  sola línea de texto. La lógica de movimiento está en `motion.ts` (pura, con pruebas); sin WebGL
  se ve el logo fijo y con `prefers-reduced-motion` la escena no se anima.
  Tipografía: Archivo variable (titulares en ancho 125 con `.font-display`) y JetBrains Mono para
  códigos. El logo y sus dorados salen de `src/lib/brand.ts`; tras cambiarlo, `npm run brand`.
- **Datos:** RLS en todas las tablas y sin GRANT a `anon`. El navegador nunca habla con la base: lo
  público pasa por endpoints/Actions de Astro con `service_role`; el admin usa Supabase Auth y la
  tabla `admins`. Cambios de esquema solo como migración nueva en `supabase/migrations/`.
- **Códigos de seguimiento:** se guarda solo su hash; intentos limitados.
- **Accesibilidad:** WCAG 2.2 AA; `prefers-reduced-motion` respetado en toda animación.
- Español en código de dominio, comentarios y commits; identificadores en inglés.
