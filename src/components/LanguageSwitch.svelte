<script lang="ts">
  import { locales, localizedPath, t, type Locale } from '../i18n';

  let { locale, path }: { locale: Locale; path: string } = $props();
  const active = $derived(locales.indexOf(locale));
</script>

<!-- Selector segmentado: una perilla sólida se posa bajo el idioma actual. -->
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
  /* Selector segmentado sobrio: carril con esquinas suaves y una perilla sólida que se desliza
     bajo el idioma actual. Sin vidrio. Sobre secciones claras la barra marca data-tone-r="light"
     y el selector cambia a su versión clara: carril gris y perilla blanca con sombra corta. */
  .lang-switch {
    position: relative;
    display: inline-grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    padding: 3px;
    border-radius: 0.6rem;
    background: color-mix(in srgb, var(--color-text) 9%, transparent);
    font: 500 0.75rem/1 var(--font-mono);
    letter-spacing: 0.08em;
    transition: background-color 0.3s ease;
  }
  .knob {
    position: absolute;
    inset-block: 3px;
    left: 3px;
    width: calc(50% - 3px);
    border-radius: 0.45rem;
    background: color-mix(in srgb, var(--color-text) 16%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-text) 14%, transparent);
    translate: calc(var(--i) * 100%) 0;
    pointer-events: none;
    transition:
      translate 0.35s var(--ease-out),
      background-color 0.3s ease,
      box-shadow 0.3s ease;
  }
  a {
    position: relative;
    display: grid;
    place-items: center;
    min-width: 3.25rem;
    height: 1.875rem;
    border-radius: 0.45rem;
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
  :global([data-tone-r='light']) .lang-switch {
    background: color-mix(in srgb, var(--color-paper-ink) 8%, transparent);
  }
  :global([data-tone-r='light']) .knob {
    background: var(--color-paper-raised);
    box-shadow:
      0 0 0 0.5px color-mix(in srgb, var(--color-paper-ink) 12%, transparent),
      0 2px 6px -2px color-mix(in srgb, var(--color-paper-ink) 30%, transparent);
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
