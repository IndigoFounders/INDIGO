import { describe, expect, it } from 'vitest';
import { damp, sceneMode, targetPose } from './motion';

describe('sceneMode', () => {
  it('sin WebGL muestra la imagen fija', () => {
    expect(sceneMode({ webgl: false, reducedMotion: false })).toBe('poster');
  });
  it('con movimiento reducido dibuja la escena una vez, sin animar', () => {
    expect(sceneMode({ webgl: true, reducedMotion: true })).toBe('still');
  });
  it('en el caso normal anima', () => {
    expect(sceneMode({ webgl: true, reducedMotion: false })).toBe('animated');
  });
});

describe('targetPose', () => {
  it('en reposo el logo mira al frente con un giro de presentación', () => {
    const pose = targetPose({ pointerX: 0, pointerY: 0, scroll: 0, time: 0 });
    expect(pose.rotationX).toBeCloseTo(0, 5);
    expect(pose.cameraZ).toBeCloseTo(9, 5);
  });

  it('el cursor inclina el logo, pero nunca más de 0,35 rad', () => {
    const far = targetPose({ pointerX: 5, pointerY: -5, scroll: 0, time: 0 });
    expect(Math.abs(far.rotationX)).toBeLessThanOrEqual(0.35);
    expect(Math.abs(far.rotationY)).toBeLessThanOrEqual(0.35 + 0.6);
    const right = targetPose({ pointerX: 1, pointerY: 0, scroll: 0, time: 0 });
    const left = targetPose({ pointerX: -1, pointerY: 0, scroll: 0, time: 0 });
    expect(right.rotationY).toBeGreaterThan(left.rotationY);
  });

  it('al hacer scroll la cámara se acerca y el logo gira', () => {
    const top = targetPose({ pointerX: 0, pointerY: 0, scroll: 0, time: 0 });
    const down = targetPose({ pointerX: 0, pointerY: 0, scroll: 1, time: 0 });
    expect(down.cameraZ).toBeLessThan(top.cameraZ);
    expect(down.rotationY).toBeGreaterThan(top.rotationY);
  });

  it('limita el scroll entre 0 y 1', () => {
    expect(targetPose({ pointerX: 0, pointerY: 0, scroll: 7, time: 0 })).toEqual(
      targetPose({ pointerX: 0, pointerY: 0, scroll: 1, time: 0 }),
    );
  });
});

describe('damp', () => {
  it('se acerca al objetivo sin pasarse', () => {
    const next = damp(0, 10, 4, 1 / 60);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(10);
  });
  it('con un paso grande llega casi al objetivo', () => {
    expect(damp(0, 10, 4, 10)).toBeCloseTo(10, 3);
  });
});
