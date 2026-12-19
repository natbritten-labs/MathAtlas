import type { Fn, Point } from './formula';

/** Graph paper with ordinary or logarithmic axes, and which curves it straightens. */
export interface Paper {
  logX: boolean;
  logY: boolean;
}

/** A function's points on the paper, leaving out anything the paper has no room for. */
export function onPaper(f: Fn, { logX, logY }: Paper, lo: number, hi: number, n = 200): Point[] {
  const out: Point[] = [];
  for (let i = 0; i <= n; i++) {
    const x = logX ? lo * (hi / lo) ** (i / n) : lo + ((hi - lo) * i) / n;
    const y = f(x);
    if (Number.isFinite(y) && (!logY || y > 0)) out.push([logX ? Math.log10(x) : x, logY ? Math.log10(y) : y]);
  }
  return out;
}

/** How far points stray from the straight line between their ends, as a share of their own height. */
export function bend(points: readonly Point[]): number {
  if (points.length < 3) return NaN;
  const [a, b] = [points[0], points[points.length - 1]];
  const ys = points.map((p) => p[1]);
  const tall = Math.max(...ys) - Math.min(...ys);
  // Ignore rounding noise on a level line.
  if (tall <= 1e-12 * Math.max(1, ...ys.map(Math.abs))) return 0;
  return Math.max(...points.map(([x, y]) => Math.abs(y - a[1] - ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])))) / tall;
}
