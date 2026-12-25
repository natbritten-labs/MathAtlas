import { conicMatrix, conicPath, type Conic, type L3 } from '@/lib/algebraic-geometry/conics';
import { symmetricEigen } from '@/lib/algebraic-geometry/linear';
import { polyline } from './kit';
import type { Frame } from './Plane';

const LINE_EPS = 1e-12;
/** The line a x + b y + c = 0, right across the frame. */
export function inkLine(ctx: CanvasRenderingContext2D, f: Frame, [a, b, c]: L3, colour: string, width = 1.5, dash: number[] = []) {
  const n = a * a + b * b;
  if (n < LINE_EPS) return;
  const [cx, cy] = [f.xInv(f.width / 2), f.yInv(f.height / 2)];
  const k = (a * cx + b * cy + c) / n;
  const [px, py] = [cx - a * k, cy - b * k];
  const far = (f.width + f.height) / f.unit;
  const l = Math.sqrt(n);
  if (Math.hypot(px - cx, py - cy) > far) return;
  polyline(ctx, [[f.x(px - (b / l) * far), f.y(py + (a / l) * far)], [f.x(px + (b / l) * far), f.y(py - (a / l) * far)]], colour, width, dash);
}
/** The two lines of a conic that has fallen apart, when they are real. */
export function linesOf(q: Conic): [L3, L3] | null {
  const { values, vectors } = symmetricEigen(conicMatrix(q));
  const order = [0, 1, 2].sort((i, j) => values[i] - values[j]);
  const [lo, hi] = [order[0], order[2]];
  if (values[lo] > 0 || values[hi] < 0) return null;
  const [r, s] = [Math.sqrt(-values[lo]), Math.sqrt(values[hi])];
  const l = [0, 1, 2].map((i) => s * vectors[hi][i] + r * vectors[lo][i]) as unknown as L3;
  const m = [0, 1, 2].map((i) => s * vectors[hi][i] - r * vectors[lo][i]) as unknown as L3;
  return [l, m];
}
export function inkConic(ctx: CanvasRenderingContext2D, f: Frame, q: Conic | null, colour: string, width = 2.5, dash: number[] = [], degenerate = false) {
  if (!q) return;
  if (degenerate) {
    linesOf(q)?.forEach((l) => inkLine(ctx, f, l, colour, width, dash));
    return;
  }
  for (const p of conicPath(q, f.view)) polyline(ctx, p.map(([x, y]) => [f.x(x), f.y(y)]), colour, width, dash);
}
