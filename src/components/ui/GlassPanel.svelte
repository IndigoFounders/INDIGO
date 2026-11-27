<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    children: Snippet;
    /** Inclina un borde con el ángulo de la marca (pendiente 1:2 del logo). */
    slant?: 'none' | 'left' | 'right';
    as?: 'div' | 'section' | 'article' | 'aside';
    label?: string;
  };

  let { children, slant = 'none', as = 'div', label }: Props = $props();
</script>

<svelte:element this={as} class="glass" data-slant={slant} aria-label={label}>
  {@render children()}
</svelte:element>

<style>
  .glass {
    --cut: 3rem;
    position: relative;
    padding: clamp(1.5rem, 4vw, 2.5rem);
    border-radius: 1.5rem;
    background:
      linear-gradient(
        180deg,
        color-mix(in srgb, var(--color-text) 7%, transparent),
        color-mix(in srgb, var(--color-text) 1.5%, transparent)
      ),
      color-mix(in srgb, var(--color-text) 2%, transparent);
    border: 1px solid var(--line);
    box-shadow:
      inset 0 1px 0 color-mix(in srgb, var(--color-text) 16%, transparent),
      0 30px 60px -30px color-mix(in srgb, var(--color-ink) 80%, transparent);
    backdrop-filter: blur(24px) saturate(140%);
  }
  /* El corte diagonal sube 1 por cada 2, como los planos del "i". */
  .glass[data-slant='right'] {
    border-radius: 1.5rem 0 1.5rem 1.5rem;
    clip-path: polygon(0 0, calc(100% - var(--cut) * 2) 0, 100% var(--cut), 100% 100%, 0 100%);
  }
  .glass[data-slant='left'] {
    border-radius: 0 1.5rem 1.5rem 1.5rem;
    clip-path: polygon(0 var(--cut), calc(var(--cut) * 2) 0, 100% 0, 100% 100%, 0 100%);
  }
</style>
