import type { Point, SofaPath } from '@/lib/frontier-geometry/sofa';

/** Inner-corner position at an arbitrary angle, by linear interpolation of the samples. */
export function cornerAt(path: SofaPath, t: number): Point {
  const N = path.length - 1;
  const s = Math.max(0, Math.min(N, (t / (Math.PI / 2)) * N));
  const i = Math.min(N - 1, Math.floor(s));
  const f = s - i;
  return { x: path[i].x + f * (path[i + 1].x - path[i].x), y: path[i].y + f * (path[i + 1].y - path[i].y) };
}

/**
 * Sofa frame → hallway frame at angle t, shifted by (su, sv) along the arms.
 * As a DOMMatrix: u = d·(p − c) + su, v = n·(p − c) + sv.
 */
function sofaToHallway(path: SofaPath, t: number, su = 0, sv = 0): DOMMatrix {
  const c = cornerAt(path, t);
  const ct = Math.cos(t);
  const st = Math.sin(t);
  return new DOMMatrix([ct, -st, st, ct, -(ct * c.x + st * c.y) + su, st * c.x - ct * c.y + sv]);
}

/** The whole move as one parameter τ ∈ [0, 3]: slide in, turn, slide out. */
export function motionAt(path: SofaPath, tau: number, travel = 3.2): DOMMatrix {
  if (tau <= 1) return sofaToHallway(path, 0, -(1 - tau) * travel, 0);
  if (tau <= 2) return sofaToHallway(path, ((tau - 1) * Math.PI) / 2);
  return sofaToHallway(path, Math.PI / 2, 0, -(tau - 2) * travel);
}

/** Hallway frame → sofa frame at angle t: the inverse of sofaToHallway(path, t). */
export function hallwayToSofa(path: SofaPath, t: number): DOMMatrix {
  return sofaToHallway(path, t).inverse();
}

/** Fill and outline the L-shaped hallway, drawn in hallway coordinates under `toScreen`. */
export function drawHallway(
  ctx: CanvasRenderingContext2D,
  toScreen: DOMMatrix,
  reach: number,
  style: { fill?: string; wall: string; width: number }
) {
  const pts = (list: [number, number][]) =>
    list.map(([u, v]) => {
      const p = toScreen.transformPoint(new DOMPoint(u, v));
      return [p.x, p.y] as [number, number];
    });
  const outline = pts([
    [-reach, 0],
    [0, 0],
    [0, -reach],
    [1, -reach],
    [1, 1],
    [-reach, 1],
  ]);
  if (style.fill) {
    ctx.beginPath();
    outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = style.fill;
    ctx.fill();
  }
  ctx.strokeStyle = style.wall;
  ctx.lineWidth = style.width;
  ctx.beginPath();
  // inner walls
  ctx.moveTo(...outline[0]);
  ctx.lineTo(...outline[1]);
  ctx.lineTo(...outline[2]);
  // outer walls
  ctx.moveTo(...outline[3]);
  ctx.lineTo(...outline[4]);
  ctx.lineTo(...outline[5]);
  ctx.stroke();
}
