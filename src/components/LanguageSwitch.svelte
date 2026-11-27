<script lang="ts">
  import { locales, localizedPath, t, type Locale } from '../i18n';

  let { locale, path }: { locale: Locale; path: string } = $props();
</script>

<nav aria-label={t(locale, 'nav.language')} class="lang-switch">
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
    display: inline-flex;
    gap: 0.25rem;
    padding: 0.25rem;
    border: 1px solid var(--line);
    border-radius: 999px;
    font: 500 0.75rem/1 var(--font-mono);
  }
  a {
    padding: 0.4rem 0.6rem;
    border-radius: 999px;
    color: var(--color-text-dim);
    text-decoration: none;
  }
  a[aria-current='true'] {
    background: var(--color-text);
    color: var(--color-ink);
  }
</style>
