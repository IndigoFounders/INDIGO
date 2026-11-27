<script lang="ts">
  import { onMount } from 'svelte';
  import { gold, markSvg } from '../../lib/brand';
  import { damp, sceneMode, targetPose, type SceneMode } from './motion';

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
      const { RoomEnvironment } =
        await import('three/examples/jsm/environments/RoomEnvironment.js');
      const { buildMarkShapes } = await import('./markGeometry');
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0, 9);

      // Luz principal cálida desde arriba a la derecha (como el brillo del logo) y un contraluz frío.
      const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
      key.position.set(4, 6, 6);
      const rim = new THREE.DirectionalLight(0xbfd3ff, 1.4);
      rim.position.set(-6, -2, -4);
      scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.08));

      const metal = (color: string, roughness: number) =>
        new THREE.MeshPhysicalMaterial({
          color,
          metalness: 1,
          roughness,
          clearcoat: 1,
          clearcoatRoughness: 0.08,
          envMapIntensity: 1.4,
        });
      const materials = {
        dot: metal(gold.light, 0.16),
        right: metal(gold.base, 0.2),
        left: metal(gold.deep, 0.42),
      };

      const shapes = buildMarkShapes(1 / 125);
      const mark = new THREE.Group();
      for (const name of ['dot', 'left', 'right'] as const) {
        const geometry = new THREE.ExtrudeGeometry(shapes[name], {
          depth: 0.22,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.022,
          bevelSegments: 6,
          curveSegments: 24,
        });
        geometry.translate(0, 0, -0.11);
        const mesh = new THREE.Mesh(geometry, materials[name]);
        // El plano izquierdo queda un poco atrás, como la sombra del logo.
        if (name === 'left') mesh.position.z = -0.05;
        mark.add(mesh);
      }
      scene.add(mark);

      const resize = () => {
        const { clientWidth: w, clientHeight: h } = host;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // En pantallas angostas la cámara retrocede para que el logo entre completo.
        camera.fov = w < h ? 42 : 30;
        camera.updateProjectionMatrix();
      };
      resize();

      const input = { pointerX: 0, pointerY: 0, scroll: 0 };
      const pose = targetPose({ ...input, time: 0 });
      const apply = () => {
        mark.rotation.set(pose.rotationX, pose.rotationY - 0.35, 0);
        camera.position.z = pose.cameraZ;
        renderer.render(scene, camera);
      };

      if (mode === 'still') {
        apply();
        ready = true;
        const onResize = () => (resize(), apply());
        addEventListener('resize', onResize);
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
      const onScroll = () => {
        input.scroll = scrollY / Math.max(1, host.offsetHeight);
      };
      addEventListener('pointermove', onPointer, { passive: true });
      addEventListener('scroll', onScroll, { passive: true });
      addEventListener('resize', resize);

      let visible = true;
      const observer = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting));
      observer.observe(host);

      const clock = new THREE.Clock();
      let frame = 0;
      const loop = () => {
        frame = requestAnimationFrame(loop);
        if (!visible || document.hidden) return;
        const dt = Math.min(clock.getDelta(), 0.1);
        const target = targetPose({ ...input, time: clock.elapsedTime });
        pose.rotationX = damp(pose.rotationX, target.rotationX, 3, dt);
        pose.rotationY = damp(pose.rotationY, target.rotationY, 3, dt);
        pose.cameraZ = damp(pose.cameraZ, target.cameraZ, 4, dt);
        apply();
        if (!ready) ready = true;
      };
      loop();

      cleanup = () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        removeEventListener('pointermove', onPointer);
        removeEventListener('scroll', onScroll);
        removeEventListener('resize', resize);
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
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- SVG fijo generado por nosotros, sin datos del usuario -->
  <div class="poster" aria-hidden="true">{@html markSvg({ idPrefix: 'poster' })}</div>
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
    display: grid;
    place-items: center;
    transition: opacity 0.8s var(--ease-out);
  }
  .poster :global(svg) {
    height: min(46vh, 60vw);
    width: auto;
    filter: drop-shadow(0 30px 60px rgb(0 0 0 / 0.8));
  }
  [data-ready] .poster {
    opacity: 0;
  }
</style>
