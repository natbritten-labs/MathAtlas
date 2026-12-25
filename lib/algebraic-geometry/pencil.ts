/** The singular members of a pencil cos θ · F + sin θ · G of plane cubics. */
import { pencilDiscriminant } from './aronhold';
import { compile, diff, type Poly } from './poly';
import { realRoots, squarefreeParts, udeg } from './univariate';

export interface Member {
  /** In degrees, from 0 to 180. */
  angle: number;
  /** How much of the total of twelve this member uses up. */
  times: number;
}
export type PencilReport = { every: true } | { every: false; real: Member[]; complex: number };
export function singularMembers(f: Poly, g: Poly): PencilReport {
  const d = pencilDiscriminant(f, g);
  if (!d.length) return { every: true };
  const real: Member[] = [];
  let used = 0;
  for (const { factor, multiplicity } of squarefreeParts(d)) for (const r of realRoots(factor)) {
    const a = (Math.atan(r.value) * 180) / Math.PI;
    real.push({ angle: a < 0 ? a + 180 : a, times: multiplicity });
    used += multiplicity;
  }
  const last = 12 - udeg(d);
  if (last) real.push({ angle: 90, times: last });
  return { every: false, real: real.sort((a, b) => a.angle - b.angle), complex: 12 - used - last };
}

export interface Pinch {
  x: number;
  y: number;
  kind: 'crossing' | 'isolated' | 'cusp';
}
/** Real singular points of one member, found by Newton's method from a grid of starting places. */
export function pinches(f: Poly, g: Poly, angle: number, reach = 6): Pinch[] {
  const [c, s] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const mix = (p: Poly, q: Poly) => {
    const [a, b] = [compile(p), compile(q)];
    return (x: number, y: number) => c * a(x, y) + s * b(x, y);
  };
  const d = (i: number, j?: number) => (j === undefined ? mix(diff(f, i), diff(g, i)) : mix(diff(diff(f, i), j), diff(diff(g, i), j)));
  const [v, fx, fy, xx, xy, yy] = [mix(f, g), d(0), d(1), d(0, 0), d(0, 1), d(1, 1)];
  const out: Pinch[] = [];
  const steps = 9;
  for (let i = 0; i <= steps; i++) for (let j = 0; j <= steps; j++) {
    let [x, y] = [-reach + (2 * reach * i) / steps + 0.013, -reach + (2 * reach * j) / steps + 0.027];
    for (let k = 0; k < 60; k++) {
      const [p, q, a, b, e] = [fx(x, y), fy(x, y), xx(x, y), xy(x, y), yy(x, y)];
      const det = a * e - b * b;
      if (Math.abs(det) < 1e-14) break;
      const [dx, dy] = [(p * e - q * b) / det, (q * a - p * b) / det];
      x -= dx;
      y -= dy;
      if (!Number.isFinite(x + y) || Math.hypot(x, y) > 1e3) break;
      if (Math.hypot(dx, dy) < 1e-12) break;
    }
    const size = 1 + Math.hypot(x, y) ** 3;
    if (!(Math.abs(fx(x, y)) + Math.abs(fy(x, y)) < 1e-7 * size && Math.abs(v(x, y)) < 1e-7 * size) || Math.hypot(x, y) > 60) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.y - y) < 1e-3)) continue;
    const det = xx(x, y) * yy(x, y) - xy(x, y) ** 2;
    out.push({ x, y, kind: Math.abs(det) < 1e-5 ? 'cusp' : det < 0 ? 'crossing' : 'isolated' });
  }
  return out;
}
