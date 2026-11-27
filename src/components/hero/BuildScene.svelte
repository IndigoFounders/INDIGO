<script lang="ts">
  import { onMount } from 'svelte';
  import type * as Three from 'three';
  import { brand } from '../../lib/brand';
  import { BUILD_DURATION, explodeOffset, pieceProgress, pieces } from './buildPlan';
  import { damp, sceneMode, type SceneMode } from './motion';

  let { poster, posterAlt }: { poster: string; posterAlt: string } = $props();

  let host: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let mode = $state<SceneMode | 'loading'>('loading');
  let ready = $state(false);
  let isBuilt = $state(false);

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
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;

      const scene = new THREE.Scene();
      // Cámara dimétrica: la elevación es el ángulo del logo (pendiente 1:2), así las aristas
      // de la escena repiten la diagonal de la marca.
      const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 200);
      const elevation = Math.atan(0.5);
      const azimuth = Math.PI / 4;
      const radius = 30;
      const target = new THREE.Vector3(0.6, 0.6, 0);
      camera.position.set(
        target.x + radius * Math.cos(elevation) * Math.sin(azimuth),
        target.y + radius * Math.sin(elevation),
        target.z + radius * Math.cos(elevation) * Math.cos(azimuth),
      );
      camera.lookAt(target);

      scene.add(new THREE.HemisphereLight('white', brand.ink, 0.5));
      const key = new THREE.DirectionalLight('white', 2.2);
      key.position.set(-6, 10, 8);
      scene.add(key);
      // Contraluz naranja: recorta las aristas contra el fondo negro.
      const rim = new THREE.DirectionalLight(brand.light, 0.7);
      rim.position.set(8, 3, -10);
      scene.add(rim);
      const glow = new THREE.PointLight(brand.base, 0, 6, 1.6);
      scene.add(glow);

      const grid = new THREE.GridHelper(40, 80, brand.mid, 'white');
      const gridMaterial = grid.material as Three.Material;
      gridMaterial.transparent = true;
      gridMaterial.opacity = 0;
      grid.position.y = -0.001;
      scene.add(grid);

      const world = new THREE.Group();
      scene.add(world);

      type Built = {
        piece: (typeof pieces)[number];
        group: Three.Group;
        body: Three.Mesh<Three.BoxGeometry, Three.MeshPhysicalMaterial>;
        edges: Three.LineSegments<Three.EdgesGeometry, Three.LineBasicMaterial>;
        edgeCount: number;
      };
      const built: Built[] = pieces.map((piece) => {
        const geometry = new THREE.BoxGeometry(...piece.size);
        const body = new THREE.Mesh(
          geometry,
          new THREE.MeshPhysicalMaterial({
            color: piece.accent ? brand.base : piece.kind === 'window' ? brand.ink : 'white',
            emissive: piece.accent ? brand.base : 'black',
            emissiveIntensity: piece.accent ? 1.4 : 0,
            metalness: 0.1,
            roughness: piece.kind === 'window' ? 0.6 : 0.25,
            clearcoat: 1,
            transparent: true,
            opacity: 0,
          }),
        );
        if (!piece.accent && piece.kind !== 'window') {
          body.material.color.set(brand.ink).lerp(new THREE.Color('white'), 0.14);
        }
        const edges = new THREE.LineSegments(
          new THREE.EdgesGeometry(geometry),
          new THREE.LineBasicMaterial({
            color: piece.accent ? brand.light : 'white',
            transparent: true,
            opacity: 0.55,
          }),
        );
        const group = new THREE.Group();
        group.add(body, edges);
        group.position.set(...piece.position);
        world.add(group);
        return { piece, group, body, edges, edgeCount: edges.geometry.attributes.position!.count };
      });

      // Línea de "impresión": un plano fino de luz que sube por la pieza que se está armando.
      const scan = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          color: brand.base,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      scan.rotation.x = -Math.PI / 2;
      world.add(scan);

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // En vertical la escena necesita más campo para entrar completa.
        camera.fov = w / h < 1 ? 21 : 16;
        camera.updateProjectionMatrix();
      };
      resize();

      const input = { pointerX: 0, pointerY: 0, scroll: 0 };
      const pose = { yaw: 0, pitch: 0, scroll: 0 };

      const draw = (time: number) => {
        let active: Built | undefined;
        for (const b of built) {
          const p = pieceProgress(b.piece, time);
          b.edges.geometry.setDrawRange(0, Math.floor(p.outline * b.edgeCount));
          b.body.material.opacity = p.solid * (b.piece.kind === 'window' ? 0.95 : 0.9);
          b.edges.material.opacity = 0.55 - p.solid * 0.3;
          b.group.position.y =
            b.piece.position[1] - (1 - p.rise) * 0.9 + explodeOffset(b.piece.layer, pose.scroll);
          if (p.outline > 0 && p.solid < 1) active = b;
        }
        gridMaterial.opacity = Math.min(1, time / 0.8) * 0.12;

        const button = built.find((b) => b.piece.accent)!;
        const lit = pieceProgress(button.piece, time).solid;
        glow.intensity = lit * 6;
        glow.position.copy(button.group.position).add(new THREE.Vector3(0, 0.6, 0.3));

        const scanMaterial = scan.material;
        if (active) {
          const { size } = active.piece;
          const p = pieceProgress(active.piece, time);
          scan.scale.set(size[0] + 0.3, size[2] + 0.3, 1);
          scan.position.set(
            active.group.position.x,
            active.group.position.y - size[1] / 2 + size[1] * p.rise,
            active.group.position.z,
          );
          scanMaterial.opacity = 0.35 * (1 - p.solid);
        } else scanMaterial.opacity = 0;

        world.rotation.y = pose.yaw;
        world.rotation.x = pose.pitch;
        renderer.render(scene, camera);
      };

      const onResize = () => (resize(), mode === 'still' && draw(BUILD_DURATION));
      addEventListener('resize', onResize);

      if (mode === 'still') {
        draw(BUILD_DURATION);
        ready = true;
        isBuilt = true;
        cleanup = () => {
          removeEventListener('resize', onResize);
          renderer.dispose();
        };
        return;
      }

      const onPointer = (e: PointerEvent) => {
        input.pointerX = (e.clientX / innerWidth) * 2 - 1;
        input.pointerY = (e.clientY / innerHeight) * 2 - 1;
      };
      const onScroll = () => (input.scroll = scrollY / Math.max(1, host.offsetHeight));
      addEventListener('pointermove', onPointer, { passive: true });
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
        pose.yaw = damp(pose.yaw, input.pointerX * 0.18 + Math.sin(elapsed * 0.25) * 0.04, 3, dt);
        pose.pitch = damp(pose.pitch, input.pointerY * 0.05, 3, dt);
        pose.scroll = damp(pose.scroll, Math.min(1, input.scroll), 5, dt);
        draw(Math.min(elapsed, BUILD_DURATION));
        if (!ready) ready = true;
        if (!isBuilt && elapsed >= BUILD_DURATION) isBuilt = true;
      };
      loop();

      cleanup = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        removeEventListener('pointermove', onPointer);
        removeEventListener('scroll', onScroll);
        removeEventListener('resize', onResize);
        renderer.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  });
</script>

<div
  class="scene"
  bind:this={host}
  data-mode={mode}
  data-ready={ready ? 'true' : undefined}
  data-built={isBuilt ? 'true' : 'false'}
>
  {#if mode === 'poster'}
    <img class="poster" src={poster} alt={posterAlt} width="951" height="836" />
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
    transition: opacity 0.8s var(--ease-out);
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
