/** Small floating-point root finders used where a count is already known exactly. */

export const horner = (c: ArrayLike<number>, x: number) => {
  let v = 0;
  for (let i = c.length - 1; i >= 0; i--) v = v * x + c[i];
  return v;
};

/**
 * All real roots of a polynomial, in order, found between the turning points of the polynomial,
 * which are the roots of its derivative. A turning point that only just misses zero, by less than
 * the rounding error of evaluating it, counts as a double root.
 */
export function realRootsOf(c: ArrayLike<number>): number[] {
  let n = c.length - 1;
  let size = 0;
  for (let i = 0; i <= n; i++) size = Math.max(size, Math.abs(c[i]));
  if (!(size > 0) || !Number.isFinite(size)) return [];
  while (n > 0 && Math.abs(c[n]) < 1e-14 * size) n--;
  if (n < 1) return [];
  if (n === 1) return [-c[0] / c[1]];
  if (n === 2) {
    const d = c[1] * c[1] - 4 * c[2] * c[0];
    const noise = 4e-16 * (c[1] * c[1] + Math.abs(4 * c[2] * c[0]));
    if (d < -noise) return [];
    if (d <= noise) return [-c[1] / (2 * c[2]), -c[1] / (2 * c[2])];
    const t = -0.5 * (c[1] + (c[1] < 0 ? -1 : 1) * Math.sqrt(d));
    const [a, b] = [t / c[2], c[0] / t];
    return a < b ? [a, b] : [b, a];
  }
  const deriv = Array.from({ length: n }, (_, i) => c[i + 1] * (i + 1));
  let bound = 0;
  for (let i = 0; i < n; i++) bound = Math.max(bound, Math.abs(c[i] / c[n]));
  bound += 1;
  const turns = realRootsOf(deriv).filter((t) => Math.abs(t) < bound);
  const edges = [-bound, ...turns, bound];
  const poly = Array.from({ length: n + 1 }, (_, i) => c[i]);
  const noise = (x: number) => {
    let s = 0;
    for (let i = n; i >= 0; i--) s = s * Math.abs(x) + Math.abs(poly[i]);
    return s * 1e-15;
  };
  const values = edges.map((x) => {
    const v = horner(poly, x);
    return Math.abs(v) < noise(x) ? 0 : v;
  });
  const out: number[] = [];
  for (let i = 0; i + 1 < edges.length; i++) {
    const [fa, fb] = [values[i], values[i + 1]];
    if (i > 0 && fa === 0) {
      out.push(edges[i]);
      // a turning point on the axis is a root from both sides unless the sign changes across it
      const [l, r] = [horner(poly, (edges[i - 1] + edges[i]) / 2), horner(poly, (edges[i] + edges[i + 1]) / 2)];
      if (l * r > 0) out.push(edges[i]);
    }
    if (fa * fb < 0) out.push(bracketed(poly, deriv, edges[i], edges[i + 1], fa));
  }
  return out;
}

/** Newton's method kept inside a bracket by bisection. */
export function bracketed(c: ArrayLike<number>, d: ArrayLike<number>, lo: number, hi: number, atLo: number): number {
  let [a, b] = [lo, hi];
  let x = (a + b) / 2;
  for (let i = 0; i < 80; i++) {
    const v = horner(c, x);
    if (v === 0) return x;
    if (v < 0 === atLo < 0) a = x;
    else b = x;
    const next = x - v / horner(d, x);
    const y = next > a && next < b ? next : (a + b) / 2;
    if (Math.abs(y - x) <= 1e-15 * Math.max(1, Math.abs(x))) return y;
    x = y;
  }
  return x;
}
