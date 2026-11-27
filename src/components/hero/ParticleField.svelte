<script lang="ts">
  import { onMount } from 'svelte';
  import { brand } from '../../lib/brand';
  import { damp, sceneMode, type SceneMode } from './motion';
  import { gridPositions, pointerLift, wave } from './particles';

  let { poster, posterAlt }: { poster: string; posterAlt: string } = $props();

  let host: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let mode = $state<SceneMode | 'loading'>('loading');
  let ready = $state(false);

  const hasWebGL = () => {
    try {
      return !!document.createElement('canvas').getContext('webgl2');
    } catch {
      return false;
    }
  };

  onMount(() => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    mode = sceneMode({ webgl: hasWebGL(), reducedMotion });
    if (mode === 'poster') return;

    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import('three');
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

      const scene = new THREE.Scene();
      scene.fog = new THREE.Fog(brand.ink, 9, 26);
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      // Mirada baja al ángulo de la marca: la superficie se aleja hacia el horizonte.
      const elevation = Math.atan(0.5) * 0.62;
      camera.position.set(0, 9 * Math.sin(elevation) + 0.6, 9 * Math.cos(elevation));
      camera.lookAt(0, -0.4, -2);

      const cols = 180;
      const rows = 90;
      const base = gridPositions(cols, rows, 30, 18);
      const positions = base.slice();
      const colors = new Float32Array(cols * rows * 3);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      // Punto redondo dibujado una vez en un canvas 2D.
      const dot = document.createElement('canvas');
      dot.width = dot.height = 64;
      const ctx = dot.getContext('2d')!;
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(32, 32, 28, 0, Math.PI * 2);
      ctx.fill();
      const sprite = new THREE.CanvasTexture(dot);

      const material = new THREE.PointsMaterial({
        size: 0.07,
        map: sprite,
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        alphaTest: 0.1,
      });
      const points = new THREE.Points(geometry, material);
      points.position.y = -1.6;
      scene.add(points);

      const white = new THREE.Color(brand.ink).lerp(new THREE.Color('white'), 0.92);
      const orange = new THREE.Color(brand.base);
      const mixed = new THREE.Color();

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.fov = w / h < 1 ? 60 : 38;
        camera.updateProjectionMatrix();
      };
      resize();

      const raycaster = new THREE.Raycaster();
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1.6);
      const hit = new THREE.Vector3();
      const ndc = new THREE.Vector2();
      const input = { pointer: null as { x: number; z: number } | null, scroll: 0 };
      const smooth = { x: 0, z: 0, strength: 0, scroll: 0 };

      const draw = (t: number) => {
        const p = input.pointer ? { x: smooth.x, z: smooth.z } : null;
        for (let i = 0; i < cols * rows; i++) {
          const x = base[i * 3]!;
          const z = base[i * 3 + 2]!;
          const lift = pointerLift(x, z, p) * smooth.strength;
          positions[i * 3 + 1] = wave(x, z, t) * (1 - smooth.scroll * 0.7) + lift;
          mixed.copy(white).lerp(orange, Math.min(1, lift * 1.6));
          colors[i * 3] = mixed.r;
          colors[i * 3 + 1] = mixed.g;
          colors[i * 3 + 2] = mixed.b;
        }
        geometry.attributes.position!.needsUpdate = true;
        geometry.attributes.color!.needsUpdate = true;
        points.rotation.y = smooth.scroll * 0.25;
        renderer.render(scene, camera);
      };

      const onResize = () => (resize(), mode === 'still' && draw(0));
      addEventListener('resize', onResize);

      if (mode === 'still') {
        draw(0);
        ready = true;
        cleanup = () => {
          removeEventListener('resize', onResize);
          renderer.dispose();
        };
        return;
      }

      const onPointer = (e: PointerEvent) => {
        const rect = host.getBoundingClientRect();
        ndc.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        raycaster.setFromCamera(ndc, camera);
        input.pointer = raycaster.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null;
      };
      const onLeave = () => (input.pointer = null);
      const onScroll = () => (input.scroll = Math.min(1, scrollY / Math.max(1, host.offsetHeight)));
      addEventListener('pointermove', onPointer, { passive: true });
      document.addEventListener('pointerleave', onLeave);
      addEventListener('scroll', onScroll, { passive: true });

      let visible = true;
      const observer = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting));
      observer.observe(host);

      const clock = new THREE.Clock();
      let elapsed = 0;
      let frame = 0;
      const loop = () => {
        frame = requestAnimationFrame(loop);
        const dt = Math.min(clock.getDelta(), 0.1);
        if (!visible || document.hidden) return;
        elapsed += dt;
        if (input.pointer) {
          smooth.x = damp(smooth.x, input.pointer.x, 6, dt);
          smooth.z = damp(smooth.z, input.pointer.z, 6, dt);
        }
        smooth.strength = damp(smooth.strength, input.pointer ? 1 : 0, 3, dt);
        smooth.scroll = damp(smooth.scroll, input.scroll, 5, dt);
        draw(elapsed);
        if (!ready) ready = true;
      };
      loop();

      cleanup = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        removeEventListener('pointermove', onPointer);
        document.removeEventListener('pointerleave', onLeave);
        removeEventListener('scroll', onScroll);
        removeEventListener('resize', onResize);
        geometry.dispose();
        material.dispose();
        sprite.dispose();
        renderer.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  });
</script>

<div class="scene" bind:this={host} data-mode={mode} data-ready={ready ? 'true' : undefined}>
  {#if mode === 'poster'}
    <img class="poster" src={poster} alt={posterAlt} width="1440" height="586" />
  {/if}
  <canvas bind:this={canvas} aria-hidden="true"></canvas>
</div>

<style>
  .scene {
    position: absolute;
    inset: 0;
  }
  canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    transition: opacity 1.2s var(--ease-out);
  }
  [data-ready] canvas {
    opacity: 1;
  }
  .poster {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
</style>
