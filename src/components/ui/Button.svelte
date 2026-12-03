<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Props = {
    children: Snippet;
    href?: string;
    variant?: 'primary' | 'ghost' | 'indigo';
    size?: 'md' | 'lg';
    type?: HTMLButtonAttributes['type'];
    disabled?: boolean;
    onclick?: (event: MouseEvent) => void;
  };

  let {
    children,
    href,
    variant = 'primary',
    size = 'md',
    type = 'button',
    disabled = false,
    onclick,
  }: Props = $props();
</script>

{#if href}
  <a class="btn" data-variant={variant} data-size={size} {href}>{@render children()}</a>
{:else}
  <button class="btn" data-variant={variant} data-size={size} {type} {disabled} {onclick}>
    {@render children()}
  </button>
{/if}

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding: 0 1.5rem;
    border-radius: 0.375rem;
    font: 600 0.9rem/1 var(--font-sans);
    letter-spacing: 0.01em;
    text-decoration: none;
    cursor: pointer;
    transition:
      transform 0.2s var(--ease-out),
      background-color 0.2s var(--ease-out),
      box-shadow 0.2s var(--ease-out);
  }
  [data-size='lg'] {
    min-width: 16rem;
    min-height: 3rem;
    padding: 0 2rem;
    font-size: 0.95rem;
  }
  .btn:active:not(:disabled) {
    transform: scale(0.97);
  }
  .btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  /* Principal: blanco sólido, texto negro. Secundario: vidrio gris. Índigo: el segundo camino del
     sitio (seguir un proyecto), el único botón con color. Como una ficha de producto. */
  [data-variant='indigo'] {
    border: 0;
    background: var(--color-indigo);
    color: var(--color-text);
  }
  [data-variant='primary'] {
    border: 0;
    background: var(--color-text);
    color: var(--color-ink);
  }
  @media (hover: hover) and (pointer: fine) {
    [data-variant='primary']:hover:not(:disabled) {
      background: var(--color-accent-light);
    }
    [data-variant='indigo']:hover:not(:disabled) {
      background: color-mix(in srgb, var(--color-indigo) 82%, var(--color-text));
    }
    [data-variant='ghost']:hover:not(:disabled) {
      background: color-mix(in srgb, var(--color-text) 20%, transparent);
    }
  }
  [data-variant='ghost'] {
    border: 0;
    background: var(--glass);
    color: var(--color-text);
    font-weight: 500;
    -webkit-backdrop-filter: blur(20px);
    backdrop-filter: blur(20px);
  }
  @media (prefers-reduced-motion: reduce) {
    .btn {
      transition: none;
    }
  }
</style>
