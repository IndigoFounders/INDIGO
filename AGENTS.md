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
- **Marca:** color de acento **naranja señal `#FF5A1F`** (logo, botón principal y la pieza que
  se enciende en el hero) sobre negro, texto blanco cálido y vidrio neutro. Los colores viven solo
  en `src/lib/brand.ts` y en los tokens de `src/styles/global.css`; una prueba
  (`src/lib/brand-usage.test.ts`) falla si aparece un hex o un `rgb()` en otro archivo. La firma visual es el
  ángulo del logo (`--brand-angle`, pendiente 1:2). Nada de morado, laptops 3D ni Inter.
- **Home:** estructura de estudio premium en `src/components/home/`, con ritmo oscuro → claro →
  naranja: hero (el logo «i» en cristal líquido, trazado por un shader WebGL en
  `src/components/hero/`, que refracta una ola de puntos en canvas 2D con un pulso de señal naranja;
  el titular queda solo para lectores de pantalla), cifras y disciplinas, trabajo seleccionado en claro, «De la
  idea al lanzamiento» (palabras que se encienden con el scroll), proceso, stack, «Por qué nos
  eligen», bloque naranja, equipo, preguntas frecuentes y cierre con los dos caminos (más «Propósito» tras las
  disciplinas). Barra de navegación fija y flotante de vidrio con reflejo, píldora que sigue al cursor y
  selector ES/EN con perilla; pie con el nombre gigante
  recortado. Los enlaces de sección viven en `src/lib/navLinks.ts`. Detrás de las secciones oscuras, un campo de partículas 3D
  (`components/AmbientField.astro`, lógica en `lib/ambient.ts`) que la cámara atraviesa con el
  scroll. Efectos: cifras que cuentan (`lib/countUp.ts`), etapas del proceso que se encienden,
  logo que gira en 3D en «Por qué nos eligen», focos de luz `.spot` + `[data-spotlight]`
  (`scripts/spotlight.ts`) e íconos reales del stack en `public/tech/` (skill-icons, MIT). La lógica pura vive en
  `hero/particles.ts`, `hero/motion.ts` y `lib/scrollLight.ts`, con pruebas. Sin WebGL se ve
  el logo plano sobre la ola; con `prefers-reduced-motion` nada se anima. Sin cifras ni
  testimonios inventados: los trabajos que no son de clientes se marcan «Concepto».
  Tipografía: Archivo variable (titulares en ancho 125 con `.font-display`) y JetBrains Mono para
  códigos. El logo sale de `src/lib/brand.ts`; tras cambiarlo, `npm run brand`.
- **Datos:** RLS en todas las tablas y sin GRANT a `anon`. El navegador nunca habla con la base: lo
  público pasa por endpoints/Actions de Astro con `service_role`; el admin usa Supabase Auth y la
  tabla `admins`. Cambios de esquema solo como migración nueva en `supabase/migrations/`.
- **Códigos de seguimiento:** se guarda solo su hash; intentos limitados.
- **Accesibilidad:** WCAG 2.2 AA; `prefers-reduced-motion` respetado en toda animación.
- Español en código de dominio, comentarios y commits; identificadores en inglés.
