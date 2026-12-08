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
- **Marca (dirección «Monolito»):** blanco y negro absoluto, sin tono: fondo negro, texto blanco,
  secciones claras en gris papel y un bloque blanco puro; el brillo lo ponen las partículas. Botón
  principal blanco sobre negro (negro sobre claro). Los colores viven solo en `src/lib/brand.ts` y en
  los tokens de `src/styles/global.css`; `src/lib/brand-usage.test.ts` falla si aparece un hex o un
  `rgb()` en otro archivo y `src/styles/monochrome.test.ts` falla si un token tiene tono (salvo
  `--color-danger`). La firma visual es el ángulo del logo (`--brand-angle`, pendiente 1:2). Nada de
  naranja, morado, laptops 3D ni Inter.
- **Home:** estructura de estudio premium en `src/components/home/`, con ritmo negro → claro →
  blanco: hero (titular gigante centrado «Construimos lo que imaginas» sobre una ola de puntos
  blancos en canvas 2D con un pulso de luz; al bajar se aleja a una pantalla pequeña entre «Hecho» y
  «a medida» y sube un horizonte de luz, lógica en `lib/heroZoom.ts`), disciplinas, trabajo en claro (el concepto propio «Norte», agencia de viajes con fotos libres de Wikimedia Commons en `public/norte/` y sus créditos, dentro de una ventana de Safari; APEX aún no se muestra por acuerdo entre socios), «De la
  idea al lanzamiento» (tres frentes —web, sistemas, apps e IA— en tarjetas con una muestra de interfaz en HTML), proceso, stack en grilla quieta, «Por qué nos
  eligen», bloque blanco con el portal de seguimiento (`home/mock/Portal.astro`), equipo, preguntas frecuentes y cierre con los dos caminos (más «Propósito» tras las
  disciplinas). Barra flotante y redondeada de vidrio líquido claro (selector de idioma y botón de cotizar con esquinas suaves, sin vidrio) (refracción con borde de colores en Chromium vía `lib/glass.ts`; el texto se invierte sobre secciones claras), con
  píldora que sigue al cursor y selector ES/EN; pie con el nombre gigante
  recortado. Los enlaces de sección viven en `src/lib/navLinks.ts`. Detrás de las secciones oscuras, un campo de partículas 3D
  (`components/AmbientField.astro`, lógica en `lib/ambient.ts`) que la cámara atraviesa con el
  scroll. Efectos: etapas del proceso que se encienden cuando la línea, que sigue la lectura, llega a ellas,
  logo que gira en 3D en «Por qué nos eligen», focos de luz `.spot` + `[data-spotlight]`
  (`scripts/spotlight.ts`) e íconos reales del stack en `public/tech/` (skill-icons, MIT). La lógica pura vive en
  `hero/particles.ts`, `hero/motion.ts` y `lib/scrollLight.ts`, con pruebas. Con `prefers-reduced-motion` nada se anima. Sin cifras ni
  testimonios inventados: los trabajos que no son de clientes se marcan «Concepto».
  Tipografía: Big Shoulders Display (titulares condensados en mayúsculas con `.font-display`),
  Hanken Grotesk para el cuerpo y JetBrains Mono solo para códigos. El logo sale de `src/lib/brand.ts`; tras cambiarlo, `npm run brand`.
- **Datos:** RLS en todas las tablas y sin GRANT a `anon`. El navegador nunca habla con la base: lo
  público pasa por endpoints/Actions de Astro con `service_role`; el admin usa Supabase Auth y la
  tabla `admins`. Cambios de esquema solo como migración nueva en `supabase/migrations/`.
- **Códigos de seguimiento:** se guarda solo su hash; intentos limitados.
- **Cotizador** (`/cotizar`): isla `components/quote/QuoteWizard.svelte`, esquema zod compartido en
  `lib/quote/schema.ts`, código en `lib/quote/trackingCode.ts`, caso de uso en
  `server/quotes/submitQuote.ts` con sus puertos (`QuoteStore`, `Mailer`, `RateLimiter`,
  `HumanCheck`) y `server/quotes/config.ts`, que en desarrollo usa dobles en memoria y en producción
  exige las claves de `.env.example`. Cotización, proyecto y fases nacen juntos en la función
  `create_quote_with_project`.
- **Seguimiento** (`/seguimiento`): isla `components/track/TrackPortal.svelte`, que envía el código
  por POST a `/api/track` (nunca en la URL). Caso de uso en `server/tracking/lookupProject.ts`:
  límite por IP con pausa corta y larga, normaliza el código y busca por su hash. Los archivos
  privados salen con enlaces firmados de 10 minutos. En desarrollo, el código `IND-7Q4K-2M9X` abre
  un proyecto de demostración.
- **Panel** (`/<idioma>/admin`): páginas de servidor con formularios (sin islas) en
  `pages/[locale]/admin/`, protegidas por `src/middleware.ts`. Ingreso con enlace mágico de
  Supabase Auth solo para correos de la tabla `admins` (`server/admin/auth.ts`); el repositorio
  (`server/admin/supabase.ts`) usa service_role después de esa verificación. Cada formulario lleva
  `intent` y se valida en `server/admin/forms.ts`. En desarrollo todo vive en
  `server/dev/memoryDb.ts` y entra `admin@indigo.test` con el enlace que se muestra en pantalla.
- **Dirección del sitio:** sin dominio propio; `lib/siteUrl.ts` toma la de Vercel o `SITE_URL`.
- **Accesibilidad:** WCAG 2.2 AA; `prefers-reduced-motion` respetado en toda animación.
- Español en código de dominio, comentarios y commits; identificadores en inglés.
