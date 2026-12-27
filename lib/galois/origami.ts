/** One fold that puts two points on two lines solves any cubic (Margherita Piazzolla Beloch, 1936). */
type P2 = readonly [number, number];
export interface FoldPlan {
  /** Lands on y = −1. */
  P: P2;
  /** Has to land on the upright line x = d. */
  Q: P2;
  d: number;
}
/** The two points and lines for m³ + am² + bm + c = 0. The slope of a crease that works is a root. */
export const foldPlan = (a: number, b: number, c: number): FoldPlan => ({ P: [0, 1], Q: [c - a, b], d: -a - c });
/** The mirror image of a point in the crease y = mx − m², which is every crease that puts P = (0, 1) on y = −1. */
export function reflect([x, y]: P2, m: number): [number, number] {
  const k = (2 * (m * x - m * m - y)) / (1 + m * m);
  return [x - m * k, y + k];
}
/** How far to the right of its line Q lands. It is 2(m³ + am² + bm + c)/(1 + m²). */
export const miss = (f: FoldPlan, m: number): number => reflect(f.Q, m)[0] - f.d;
/** Real roots of m³ + am² + bm + c, by halving between turning points. */
export function realRoots(a: number, b: number, c: number): number[] {
  const f = (m: number) => ((m + a) * m + b) * m + c;
  const R = 2 + Math.abs(a) + Math.abs(b) + Math.abs(c);
  const D = a * a - 3 * b;
  const cuts = [-R, ...(D > 0 ? [(-a - Math.sqrt(D)) / 3, (-a + Math.sqrt(D)) / 3] : []), R];
  const out: number[] = [];
  for (let i = 1; i < cuts.length; i++) {
    let [lo, hi] = [cuts[i - 1], cuts[i]];
    if (Math.abs(f(lo)) < 1e-12) { if (!out.some((r) => Math.abs(r - lo) < 1e-6)) out.push(lo); continue; }
    if (f(lo) * f(hi) > 0) continue;
    for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; }
    const r = (lo + hi) / 2;
    if (!out.some((q) => Math.abs(q - r) < 1e-6)) out.push(r);
  }
  return out;
}
