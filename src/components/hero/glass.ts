import { FRAG, VERT } from './shader';

export interface GlassFrame {
  time: number;
  /** 0 → 1 durante la intro (gotas que se funden en el logo). */
  intro: number;
  yaw: number;
  pitch: number;
  /** Cursor suavizado, -1..1: mueve la luz principal. */
  light: [number, number];
  /** Acento en color lineal 0–1. */
  accent: [number, number, number];
  /** Cuánto naranja hay en los reflejos (0–1,5). */
  tint: number;
  /** Brillo suave alrededor del logo (0–2). */
  halo: number;
  /** Píxeles de dispositivo por píxel CSS. */
  scale: number;
  /** Canvas que se ve refractado a través del cristal (la ola de puntos). */
  backdrop: HTMLCanvasElement | null;
}

const UNIFORMS = [
  'uRes',
  'uTime',
  'uRot',
  'uAccent',
  'uTint',
  'uIntro',
  'uLight',
  'uHalo',
  'uRect',
  'uBg',
] as const;
type UniformName = (typeof UNIFORMS)[number];

/** Devuelve null si no hay WebGL o el shader no enlaza, para mostrar el logo plano. */
export function createGlass(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', {
    premultipliedAlpha: true,
    alpha: true,
    antialias: false,
  });
  if (!gl) return null;

  const compile = (type: number, src: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    return shader;
  };

  const program = gl.createProgram()!;
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // Un triángulo que cubre todo el lienzo.
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0, 0, 0, 0]),
  );
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const u = {} as Record<UniformName, WebGLUniformLocation | null>;
  for (const name of UNIFORMS) u[name] = gl.getUniformLocation(program, name);
  gl.uniform1i(u.uBg, 0);

  function render(f: GlassFrame) {
    const w = Math.max(1, Math.round(canvas.clientWidth * f.scale));
    const h = Math.max(1, Math.round(canvas.clientHeight * f.scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl!.viewport(0, 0, w, h);

    // Dónde cae el lienzo del cristal dentro del lienzo de fondo (normalizado).
    let rect: [number, number, number, number] = [0, 0, 1, 1];
    const bd = f.backdrop;
    if (bd && bd.width > 1) {
      const gr = canvas.getBoundingClientRect();
      const dr = bd.getBoundingClientRect();
      if (dr.width > 0 && dr.height > 0) {
        rect = [
          (gr.left - dr.left) / dr.width,
          (gr.top - dr.top) / dr.height,
          gr.width / dr.width,
          gr.height / dr.height,
        ];
      }
      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, tex);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, bd);
    }

    gl!.uniform2f(u.uRes, w, h);
    gl!.uniform1f(u.uTime, f.time);
    gl!.uniform2f(u.uRot, f.yaw, f.pitch);
    gl!.uniform3f(u.uAccent, ...f.accent);
    gl!.uniform1f(u.uTint, f.tint);
    gl!.uniform1f(u.uHalo, f.halo);
    gl!.uniform1f(u.uIntro, f.intro);
    gl!.uniform2f(u.uLight, f.light[0], f.light[1]);
    gl!.uniform4f(u.uRect, ...rect);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }

  function dispose() {
    gl!.deleteTexture(tex);
    gl!.deleteBuffer(buffer);
    gl!.deleteProgram(program);
  }

  return { render, dispose };
}
