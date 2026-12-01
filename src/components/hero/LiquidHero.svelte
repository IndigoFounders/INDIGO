<script lang="ts">
  // Logo de INDIGO en cristal líquido sobre la ola de puntos. El cristal refracta el canvas de
  // puntos (que vive en Hero.astro, a lo ancho del hero) y la luz sigue al cursor.
  import { onMount } from 'svelte';
  import { brand, markSvg } from '../../lib/brand';
  import { createGlass } from './glass';
  import {
    adaptScale,
    damp,
    introProgress,
    pointerTarget,
    pulsePhase,
    sceneMode,
    toLinear,
    type SceneMode,
  } from './motion';
  import { drawWave, hexToRgb, waveDots } from './particles';

  let { label }: { label: string } = $props();

  let host: HTMLDivElement;
  let glassCanvas: HTMLCanvasElement;
  let mode = $state<SceneMode | 'loading'>('loading');
  let ready = $state(false);

  const accent = hexToRgb(brand.base);
  const base = hexToRgb(brand.text);
  const accentLinear = toLinear(accent);
  // Fotograma de reposo: el logo ya formado, de tres cuartos.
  const REST = 6;

  onMount(() => {
    const hero = host.closest<HTMLElement>('.hero')!;
    const dots = hero.querySelector<HTMLCanvasElement>('canvas.dots')!;
    const ctx = dots.getContext('2d');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const glass = createGlass(glassCanvas);
    mode = sceneMode({ webgl: !!glass, reducedMotion });

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, client: null as { x: number; y: number } | null };
    let scale = Math.min(devicePixelRatio || 1, 1.25);

    const draw = (time: number) => {
      if (ctx) {
        const dpr = Math.min(devicePixelRatio || 1, 1.5);
        const W = Math.max(1, Math.round(dots.clientWidth * dpr));
        const H = Math.max(1, Math.round(dots.clientHeight * dpr));
        if (dots.width !== W || dots.height !== H) {
          dots.width = W;
          dots.height = H;
        }
        let local: { x: number; y: number } | null = null;
        if (pointer.client) {
          const r = dots.getBoundingClientRect();
          local = {
            x: ((pointer.client.x - r.left) / r.width) * W,
            y: ((pointer.client.y - r.top) / r.height) * H,
          };
        }
        ctx.clearRect(0, 0, W, H);
        const pulse = reducedMotion ? null : pulsePhase(time);
        drawWave(
          ctx,
          waveDots({ width: W, height: H, time, pointer: local, dpr, pulse }),
          base,
          accent,
        );
      }
      if (!glass) return;
      const intro = reducedMotion ? 1 : introProgress(time);
      const sway = reducedMotion ? -0.3 : 0.42 * Math.sin(time * 0.4) - 0.18;
      glass.render({
        time,
        intro,
        yaw: sway + pointer.x * 0.55 + (1 - intro) * 1.2,
        pitch: (reducedMotion ? 0 : 0.08 * Math.sin(time * 0.55)) + pointer.y * 0.3,
        light: [pointer.x, pointer.y],
        accent: accentLinear,
        tint: 0.45,
        halo: 0.5,
        scale,
        backdrop: dots,
      });
    };

    const onResize = () => mode !== 'animated' && draw(REST);
    addEventListener('resize', onResize);

    if (mode !== 'animated') {
      draw(REST);
      ready = true;
      return () => {
        removeEventListener('resize', onResize);
        glass?.dispose();
      };
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointer.client = { x: e.clientX, y: e.clientY };
      [pointer.tx, pointer.ty] = pointerTarget(e.clientX, e.clientY, hero.getBoundingClientRect());
    };
    const onLeave = () => {
      pointer.client = null;
      pointer.tx = 0;
      pointer.ty = 0;
    };
    hero.addEventListener('pointermove', onMove, { passive: true });
    hero.addEventListener('pointerleave', onLeave);

    // Se pausa cuando el hero sale de la pantalla.
    let visible = true;
    const observer = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting));
    observer.observe(hero);

    const start = performance.now();
    let last = start;
    let frameMs = 0;
    let frames = 0;
    let raf = 0;
    const cap = Math.min(devicePixelRatio || 1, 1.6);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const now = performance.now();
      const dt = now - last;
      last = now;
      if (!visible || document.hidden) return;
      pointer.x = damp(pointer.x, pointer.tx, 3.7, dt / 1000);
      pointer.y = damp(pointer.y, pointer.ty, 3.7, dt / 1000);
      // Resolución adaptable: mide 30 cuadros y ajusta.
      frameMs += dt;
      if (++frames >= 30) {
        scale = adaptScale(scale, frameMs / frames, cap);
        frameMs = 0;
        frames = 0;
      }
      draw((now - start) / 1000);
      if (!ready) ready = true;
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
      removeEventListener('resize', onResize);
      glass?.dispose();
    };
  });
</script>

<div class="scene" bind:this={host} data-mode={mode} data-ready={ready ? 'true' : undefined}>
  <canvas
    bind:this={glassCanvas}
    class="glass"
    role="img"
    aria-label={label}
    hidden={mode === 'poster'}
  ></canvas>
  {#if mode === 'poster'}
    <!-- El SVG sale de brand.ts (código propio, sin datos del usuario). -->
    <!-- eslint-disable-next-line svelte/no-at-html-tags -->
    <div class="fallback">{@html markSvg({ idPrefix: 'hero', title: label })}</div>
  {/if}
</div>

<style>
  .scene {
    position: absolute;
    inset: 0;
  }
  .glass {
    position: absolute;
    inset: 0;
    display: block;
    width: 100%;
    height: 100%;
  }
  .glass[hidden] {
    display: none;
  }
  .fallback {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
  }
  .fallback :global(svg) {
    width: auto;
    height: 62%;
  }
</style>
