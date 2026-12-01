// Vidrio líquido de la barra: un mapa de desplazamiento que deforma el fondo solo en una franja
// junto al borde, empujando hacia dentro como el canto de una lente. El centro queda intacto.

export interface GlassBox {
  width: number;
  height: number;
  radius: number;
  /** Ancho de la franja que refracta, en px. */
  edge: number;
}

const NONE = { dx: 0, dy: 0 };

/** Desplazamiento en (x, y), de -1 a 1 por eje, apuntando hacia el interior de la caja. */
export function edgeDisplacement(x: number, y: number, box: GlassBox) {
  const hw = box.width / 2;
  const hh = box.height / 2;
  const r = Math.min(box.radius, hw, hh);
  const px = x - hw;
  const py = y - hh;
  const qx = Math.abs(px) - (hw - r);
  const qy = Math.abs(py) - (hh - r);
  // Distancia con signo a una caja redondeada (negativa dentro).
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const depth = -(outside + Math.min(Math.max(qx, qy), 0) - r);
  if (depth >= box.edge || depth < 0) return NONE;
  let nx = 0;
  let ny = 0;
  if (qx > 0 && qy > 0) {
    nx = (Math.sign(px) * qx) / outside;
    ny = (Math.sign(py) * qy) / outside;
  } else if (qx > qy) {
    nx = Math.sign(px);
  } else {
    ny = Math.sign(py);
  }
  const force = (1 - depth / box.edge) ** 2;
  return { dx: -nx * force || 0, dy: -ny * force || 0 };
}

/** Píxeles RGBA del mapa: rojo = desplazamiento en x, verde = en y (128 es neutro). */
export function displacementMap(box: GlassBox) {
  const w = Math.max(1, Math.round(box.width));
  const h = Math.max(1, Math.round(box.height));
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const { dx, dy } = edgeDisplacement(x + 0.5, y + 0.5, box);
      const i = (y * w + x) * 4;
      data[i] = 128 + dx * 127;
      data[i + 1] = 128 + dy * 127;
      data[i + 2] = 128;
      data[i + 3] = 255;
    }
  }
  return { width: w, height: h, data };
}
