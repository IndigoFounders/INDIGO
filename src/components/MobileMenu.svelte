<script lang="ts">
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

  $effect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (open = false);
    // A 960 px el menú se oculta por CSS: si sigue abierto, la página queda sin scroll.
    const desktop = matchMedia('(min-width: 960px)');
    const onWide = (e: { matches: boolean }) => e.matches && (open = false);
    addEventListener('keydown', onKey);
    desktop.addEventListener('change', onWide);
    return () => {
      removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onWide);
    };
  });
</script>

<button
  class="toggle"
  type="button"
  aria-expanded={open}
  aria-controls="mobile-menu"
  aria-label={open ? labels.close : labels.open}
  onclick={() => (open = !open)}
>
  <span class:open></span>
</button>

<nav id="mobile-menu" class="panel" aria-label={labels.menu} hidden={!open}>
  <ul>
    {#each links as link, i (link.href)}
      <li style={`--i:${i}`}>
        <a href={link.href} onclick={() => (open = false)}>{link.label}</a>
      </li>
    {/each}
  </ul>
  <div class="ctas">
    <a class="primary" href={quote.href} onclick={() => (open = false)}>{quote.label}</a>
    <a class="ghost" href={track.href} onclick={() => (open = false)}>{track.label}</a>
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
    /* El header tiene backdrop-filter: el panel se posiciona respecto a él, justo debajo. */
    position: fixed;
    inset: 100% 0 auto;
    height: calc(100dvh - 4rem);
    z-index: 49;
    display: grid;
    align-content: space-between;
    gap: 2rem;
    padding: 2rem var(--gutter) calc(2rem + env(safe-area-inset-bottom));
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
