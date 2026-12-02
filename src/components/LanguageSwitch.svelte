<script lang="ts">
  import { locales, localizedPath, t, type Locale } from '../i18n';

  let { locale, path }: { locale: Locale; path: string } = $props();
  const active = $derived(locales.indexOf(locale));
</script>

<!-- Selector segmentado: una perilla clara se posa bajo el idioma actual. -->
<nav aria-label={t(locale, 'nav.language')} class="lang-switch">
  <span class="knob" aria-hidden="true" style:--i={String(active)}></span>
  {#each locales as option (option)}
    <a
      href={localizedPath(option, path)}
      hreflang={option}
      aria-current={option === locale ? 'true' : undefined}
    >
      {option.toUpperCase()}
    </a>
  {/each}
</nav>

<style>
  /* Píldora con una burbuja de vidrio que se desliza bajo el idioma actual (como un interruptor
     de vidrio líquido). La burbuja sobresale un poco del carril. Sobre secciones claras la barra
     marca data-tone-r="light" y el selector cambia a su versión clara, que es donde más luce. */
  .lang-switch {
    position: relative;
    display: inline-grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    padding: 4px;
    border-radius: 99rem;
    background: color-mix(in srgb, var(--color-text) 9%, transparent);
    box-shadow: inset 0 1px 2px color-mix(in srgb, var(--color-ink) 45%, transparent);
    font: 500 0.75rem/1 var(--font-mono);
    letter-spacing: 0.08em;
    transition:
      background-color 0.3s ease,
      box-shadow 0.3s ease;
  }
  .knob {
    position: absolute;
    inset-block: -2px;
    left: 2px;
    width: calc(50% - 2px);
    border-radius: 99rem;
    background:
      radial-gradient(
        120% 80% at 50% 0%,
        color-mix(in srgb, var(--color-text) 26%, transparent),
        transparent 60%
      ),
      color-mix(in srgb, var(--color-text) 8%, transparent);
    box-shadow:
      inset 0 0 0 1px color-mix(in srgb, var(--color-text) 38%, transparent),
      inset 0 1px 1px color-mix(in srgb, var(--color-text) 60%, transparent),
      inset 0 -6px 10px -6px color-mix(in srgb, var(--color-text) 30%, transparent),
      0 6px 16px -6px color-mix(in srgb, var(--color-ink) 70%, transparent);
    -webkit-backdrop-filter: saturate(1.6) brightness(1.15);
    backdrop-filter: saturate(1.6) brightness(1.15);
    translate: calc(var(--i) * 100%) 0;
    pointer-events: none;
    transition:
      translate 0.45s cubic-bezier(0.34, 1.45, 0.45, 1),
      background-color 0.3s ease,
      box-shadow 0.3s ease;
  }
  a {
    position: relative;
    display: grid;
    place-items: center;
    min-width: 2.875rem;
    height: 2rem;
    border-radius: 99rem;
    color: var(--color-text-dim);
    text-decoration: none;
    transition: color 0.3s ease;
  }
  a[aria-current='true'] {
    color: var(--color-text);
    font-weight: 600;
  }
  @media (hover: hover) and (pointer: fine) {
    a:not([aria-current='true']):hover {
      color: var(--color-text);
    }
  }
  a:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
  /* Versión clara: carril gris hundido y burbuja blanca brillante con sombra suave. */
  :global([data-tone-r='light']) .lang-switch {
    background: color-mix(in srgb, var(--color-paper-ink) 7%, transparent);
    box-shadow: inset 0 1px 3px color-mix(in srgb, var(--color-paper-ink) 18%, transparent);
  }
  :global([data-tone-r='light']) .knob {
    background:
      radial-gradient(
        120% 80% at 50% 0%,
        var(--color-paper-raised),
        color-mix(in srgb, var(--color-paper-raised) 55%, transparent) 70%
      ),
      color-mix(in srgb, var(--color-paper-raised) 35%, transparent);
    box-shadow:
      inset 0 0 0 1px color-mix(in srgb, var(--color-paper-raised) 90%, transparent),
      inset 0 -6px 10px -6px color-mix(in srgb, var(--color-paper-ink) 14%, transparent),
      0 0 0 0.5px color-mix(in srgb, var(--color-paper-ink) 14%, transparent),
      0 8px 18px -8px color-mix(in srgb, var(--color-paper-ink) 45%, transparent);
  }
  :global([data-tone-r='light']) .lang-switch a {
    color: var(--color-paper-dim);
  }
  :global([data-tone-r='light']) .lang-switch a[aria-current='true'] {
    color: var(--color-paper-ink);
  }
  @media (prefers-reduced-motion: reduce) {
    .knob {
      transition:
        background-color 0.3s ease,
        box-shadow 0.3s ease;
    }
  }
</style>
