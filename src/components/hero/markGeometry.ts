import { Shape } from 'three';

/**
 * Los tres planos del "i" en coordenadas del SVG del logo (viewBox 8 4 158 359, Y hacia abajo).
 * El cuerpo del logo es un solo paralelogramo recortado en x = 87; aquí se separa en dos planos
 * para darles materiales distintos (sombra a la izquierda, luz a la derecha), como en el logo.
 */
type Point = [number, number];
type Command = { type: 'M' | 'L'; to: Point } | { type: 'Q'; control: Point; to: Point };

export interface MarkPart {
  name: 'dot' | 'left' | 'right';
  commands: Command[];
}

// Los bordes largos tienen pendiente −1/2; en x = 87 cortan a y = 143.5 (arriba) y 321.5 (abajo).
export const markParts: MarkPart[] = [
  {
    name: 'dot',
    commands: [
      { type: 'M', to: [50, 67] },
      { type: 'Q', control: [50, 54], to: [61.63, 48.19] },
      { type: 'L', to: [136.53, 10.74] },
      { type: 'Q', control: [141, 8.5], to: [141, 13.5] },
      { type: 'L', to: [141, 58.5] },
      { type: 'Q', control: [141, 71.5], to: [129.37, 77.31] },
      { type: 'L', to: [54.47, 114.76] },
      { type: 'Q', control: [50, 117], to: [50, 112] },
    ],
  },
  {
    name: 'left',
    commands: [
      { type: 'M', to: [12, 196] },
      { type: 'Q', control: [12, 181], to: [25.42, 174.29] },
      { type: 'L', to: [87, 143.5] },
      { type: 'L', to: [87, 321.5] },
      { type: 'L', to: [17.37, 356.32] },
      { type: 'Q', control: [12, 359], to: [12, 353] },
    ],
  },
  {
    name: 'right',
    commands: [
      { type: 'M', to: [87, 143.5] },
      { type: 'L', to: [156.63, 108.68] },
      { type: 'Q', control: [162, 106], to: [162, 112] },
      { type: 'L', to: [162, 269] },
      { type: 'Q', control: [162, 284], to: [148.58, 290.71] },
      { type: 'L', to: [87, 321.5] },
    ],
  },
];

const allPoints = markParts.flatMap((p) =>
  p.commands.flatMap((c) => (c.type === 'Q' ? [c.control, c.to] : [c.to])),
);
export const markBounds = {
  minX: Math.min(...allPoints.map(([x]) => x)),
  maxX: Math.max(...allPoints.map(([x]) => x)),
  minY: Math.min(...allPoints.map(([, y]) => y)),
  maxY: Math.max(...allPoints.map(([, y]) => y)),
};

/** Formas de Three centradas en el origen, con Y hacia arriba y escala opcional. */
export function buildMarkShapes(scale = 1): Record<MarkPart['name'], Shape> {
  const cx = (markBounds.minX + markBounds.maxX) / 2;
  const cy = (markBounds.minY + markBounds.maxY) / 2;
  const tx = ([x, y]: Point): Point => [(x - cx) * scale, (cy - y) * scale];

  const entries = markParts.map((part) => {
    const shape = new Shape();
    for (const command of part.commands) {
      const [x, y] = tx(command.to);
      if (command.type === 'Q') {
        const [qx, qy] = tx(command.control);
        shape.quadraticCurveTo(qx, qy, x, y);
      } else if (command.type === 'M') shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return [part.name, shape] as const;
  });
  return Object.fromEntries(entries) as Record<MarkPart['name'], Shape>;
}
