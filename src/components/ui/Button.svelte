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
    background: linear-gradient(180deg, var(--color-gold-light), var(--color-gold));
    color: var(--color-ink);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.45),
      0 8px 24px -12px var(--color-gold);
  }
  [data-variant='primary']:hover:not(:disabled) {
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.55),
      0 12px 32px -10px var(--color-gold);
  }
  [data-variant='ghost'] {
    border: 1px solid var(--line-strong);
    background: rgb(255 255 255 / 0.03);
    color: var(--color-text);
    backdrop-filter: blur(12px);
  }
  [data-variant='ghost']:hover:not(:disabled) {
    border-color: var(--color-gold-mid);
    background: rgb(212 164 71 / 0.08);
  }
  @media (prefers-reduced-motion: reduce) {
    .btn {
      transition: none;
    }
  }
</style>
