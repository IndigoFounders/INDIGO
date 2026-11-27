<script lang="ts">
  import { tick } from 'svelte';

  type Link = { label: string; href: string };
  let {
    links,
    quote,
    track,
    labels,
  }: {
    links: Link[];
    quote: Link;
    track: Link;
    labels: { menu: string; open: string; close: string };
  } = $props();

  let open = $state(false);
  let toggle: HTMLButtonElement;
  let panel: HTMLElement;

  // Cierra el menú; con Escape el foco vuelve al botón que lo abrió.
  function close(returnFocus = false) {
    open = false;
    if (returnFocus) toggle?.focus();
  }

  $effect(() => {
    if (!open) return;
    const root = document.documentElement;
    // Mientras está abierto, el resto de la página no recibe foco ni scroll. La barra queda
    // accesible a propósito: ahí están el botón de cerrar, el logo y el idioma.
    const behind = [...document.querySelectorAll<HTMLElement>('main, footer')];
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    behind.forEach((el) => (el.inert = true));
    tick().then(() => panel?.querySelector('a')?.focus());

    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close(true);
    // A 960 px el menú se oculta por CSS (mismo corte que en SiteHeader.astro): si sigue abierto, la página queda sin scroll.
    const desktop = matchMedia('(min-width: 960px)');
    const onWide = (e: { matches: boolean }) => e.matches && close();
    addEventListener('keydown', onKey);
    desktop.addEventListener('change', onWide);
    return () => {
      root.style.overflow = previousOverflow;
      behind.forEach((el) => (el.inert = false));
      removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onWide);
    };
  });
</script>

<button
  bind:this={toggle}
  class="toggle"
  type="button"
  aria-expanded={open}
  aria-controls="mobile-menu"
  aria-label={open ? labels.close : labels.open}
  onclick={() => (open = !open)}
>
  <span class:open></span>
</button>

<nav bind:this={panel} id="mobile-menu" class="panel" aria-label={labels.menu} hidden={!open}>
  <ul>
    {#each links as link, i (link.href)}
      <li style={`--i:${i}`}>
        <a href={link.href} onclick={() => close()}>{link.label}</a>
      </li>
    {/each}
  </ul>
  <div class="ctas">
    <a class="primary" href={quote.href} onclick={() => close()}>{quote.label}</a>
    <a class="ghost" href={track.href} onclick={() => close()}>{track.label}</a>
  </div>
</nav>

<style>
  .toggle {
    position: relative;
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    border: 1px solid var(--line-strong);
    border-radius: 50%;
    background: transparent;
    color: var(--color-text);
    cursor: pointer;
  }
  .toggle span,
  .toggle span::before {
    display: block;
    width: 1rem;
    height: 1.5px;
    background: currentColor;
    transition:
      rotate 0.3s var(--ease-out),
      translate 0.3s var(--ease-out);
  }
  .toggle span {
    translate: 0 -3px;
  }
  .toggle span::before {
    content: '';
    translate: 0 6px;
  }
  .toggle span.open {
    translate: 0 0;
    rotate: 45deg;
  }
  .toggle span.open::before {
    translate: 0 0;
    rotate: -90deg;
  }
  .panel {
    /* Cubre la pantalla por detrás de la barra flotante (z-index negativo dentro de ella). */
    position: fixed;
    inset: 0;
    z-index: -1;
    display: grid;
    align-content: space-between;
    gap: 2rem;
    padding: 6.5rem var(--gutter) calc(2rem + env(safe-area-inset-bottom));
    background: var(--color-ink);
    overflow-y: auto;
  }
  .panel[hidden] {
    display: none;
  }
  ul {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    border-bottom: 1px solid var(--line);
    animation: rise 0.5s var(--ease-out) both;
    animation-delay: calc(var(--i) * 40ms);
  }
  li a {
    display: block;
    padding-block: 1.1rem;
    color: var(--color-text);
    font-family: var(--font-display);
    font-size: 2rem;
    font-variation-settings: 'wdth' 125;
    font-weight: 500;
    letter-spacing: -0.02em;
    text-decoration: none;
  }
  .ctas {
    display: grid;
    gap: 0.75rem;
  }
  .ctas a {
    display: grid;
    place-items: center;
    min-height: 3.25rem;
    border-radius: 99px;
    font-weight: 500;
    text-decoration: none;
  }
  .primary {
    background: var(--color-accent);
    color: var(--color-ink);
  }
  .ghost {
    border: 1px solid var(--line-strong);
    color: var(--color-text);
  }
  @keyframes rise {
    from {
      opacity: 0;
      translate: 0 0.75rem;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    li {
      animation: none;
    }
    .toggle span,
    .toggle span::before {
      transition: none;
    }
  }
</style>
