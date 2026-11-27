<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  type Props = {
    children: Snippet;
    href?: string;
    variant?: 'primary' | 'ghost';
    type?: HTMLButtonAttributes['type'];
    disabled?: boolean;
    onclick?: (event: MouseEvent) => void;
  };

  let {
    children,
    href,
    variant = 'primary',
    type = 'button',
    disabled = false,
    onclick,
  }: Props = $props();
</script>

{#if href}
  <a class="btn" data-variant={variant} {href}>{@render children()}</a>
{:else}
  <button class="btn" data-variant={variant} {type} {disabled} {onclick}>
    {@render children()}
  </button>
{/if}

<style>
  .btn {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 3rem;
    padding: 0 1.5rem;
    border-radius: 999px;
    font: 500 0.95rem/1 var(--font-sans);
    letter-spacing: 0.01em;
    text-decoration: none;
    cursor: pointer;
    transition:
      transform 0.2s var(--ease-out),
      background-color 0.2s var(--ease-out),
      box-shadow 0.2s var(--ease-out);
  }
  .btn:active:not(:disabled) {
    transform: scale(0.97);
  }
  .btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  [data-variant='primary'] {
    border: 0;
    background: var(--color-accent);
    color: var(--color-ink);
  }
  [data-variant='primary']:hover:not(:disabled) {
    background: var(--color-accent-light);
    box-shadow: 0 12px 34px -12px color-mix(in srgb, var(--color-accent) 70%, transparent);
  }
  [data-variant='ghost'] {
    border: 1px solid var(--line-strong);
    background: color-mix(in srgb, var(--color-text) 3%, transparent);
    color: var(--color-text);
    backdrop-filter: blur(12px);
  }
  [data-variant='ghost']:hover:not(:disabled) {
    border-color: color-mix(in srgb, var(--color-text) 40%, transparent);
    background: color-mix(in srgb, var(--color-text) 8%, transparent);
  }
  @media (prefers-reduced-motion: reduce) {
    .btn {
      transition: none;
    }
  }
</style>
