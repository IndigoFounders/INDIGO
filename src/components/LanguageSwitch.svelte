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
  .lang-switch {
    position: relative;
    display: inline-grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    padding: 3px;
    border-radius: 0.3rem;
    background: color-mix(in srgb, var(--color-text) 7%, transparent);
    font: 500 0.75rem/1 var(--font-mono);
    letter-spacing: 0.08em;
  }
  .knob {
    position: absolute;
    inset-block: 3px;
    left: 3px;
    width: calc(50% - 3px);
    border-radius: 0.3rem;
    background: color-mix(in srgb, var(--color-text) 92%, transparent);
    box-shadow: 0 2px 8px -2px color-mix(in srgb, var(--color-ink) 50%, transparent);
    translate: calc(var(--i) * 100%) 0;
    pointer-events: none;
    transition: translate 0.4s cubic-bezier(0.34, 1.45, 0.45, 1);
  }
  a {
    position: relative;
    display: grid;
    place-items: center;
    min-width: 2.875rem;
    height: 2.25rem;
    border-radius: 0.3rem;
    color: color-mix(in srgb, var(--color-text) 78%, transparent);
    text-decoration: none;
    transition: color 0.3s ease;
  }
  a[aria-current='true'] {
    color: var(--color-ink);
  }
  @media (hover: hover) and (pointer: fine) {
    a:not([aria-current='true']):hover {
      color: var(--color-text);
    }
  }
  a:focus-visible {
    outline: 2px solid var(--color-text);
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    .knob {
      transition: none;
    }
  }
</style>
