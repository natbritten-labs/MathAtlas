import type { Fn, Point } from './formula';

/** Polynomials as coefficient lists, lowest power first: 3x² − 2 is [−2, 0, 3]. */
export type Poly = readonly number[];

/** Drop zero leading coefficients (the zero polynomial becomes [0]). */
export function trim(p: Poly): number[] {
  let n = p.length;
  while (n > 1 && p[n - 1] === 0) n--;
  return n ? p.slice(0, n) : [0];
}

export const degree = (p: Poly) => trim(p).length - 1;

/** Horner's rule. */
export function evalPoly(p: Poly, x: number): number {
  let y = 0;
  for (let k = p.length - 1; k >= 0; k--) y = y * x + p[k];
  return y;
}

export function multiply(p: Poly, q: Poly): number[] {
  const out = new Array<number>(p.length + q.length - 1).fill(0);
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j] += a * b)));
  return out;
}

/** lead·(x − r₁)(x − r₂)…, expanded. */
export const fromRoots = (roots: readonly number[], lead = 1): number[] => roots.reduce<number[]>((p, r) => multiply(p, [-r, 1]), [lead]);

/** Long division: p = q·d + r with the degree of r below that of d. */
export function divide(p: Poly, d: Poly): { quotient: number[]; remainder: number[] } {
  const divisor = trim(d);
  const top = divisor[divisor.length - 1];
  if (top === 0) throw new Error('Cannot divide by zero');
  const rest = [...trim(p)];
  const quotient = new Array<number>(Math.max(1, rest.length - divisor.length + 1)).fill(0);
  for (let k = rest.length - divisor.length; k >= 0; k--) {
    const f = rest[k + divisor.length - 1] / top;
    quotient[k] = f;
    for (let j = 0; j < divisor.length; j++) rest[k + j] -= f * divisor[j];
    rest[k + divisor.length - 1] = 0;
  }
  return { quotient, remainder: trim(rest.slice(0, Math.max(1, divisor.length - 1))) };
}

export const derivative = (p: Poly): number[] => (p.length > 1 ? p.slice(1).map((c, k) => c * (k + 1)) : [0]);

export interface Root {
  x: number;
  multiplicity: number;
}

/**
 * The real roots, with multiplicities. Between neighbouring roots of the derivative a polynomial only
 * rises or only falls, so each such stretch holds at most one root, found by halving; a root of the
 * derivative that is also a root of p is a repeated root, one step more repeated than in the derivative.
 */
export function realRoots(input: Poly): Root[] {
  const p = trim(input);
  if (p.length < 2) return [];
  if (p.length === 2) return [{ x: -p[0] / p[1] + 0, multiplicity: 1 }];
  const turning = realRoots(derivative(p));
  const bound = 1 + Math.max(...p.slice(0, -1).map((c) => Math.abs(c / p[p.length - 1])));
  const size = (x: number) => p.reduce((s, c, k) => s + Math.abs(c) * Math.abs(x) ** k, 0);
  const isZero = (x: number) => Math.abs(evalPoly(p, x)) <= 1e-11 * size(x);
  const roots: Root[] = turning.filter((t) => isZero(t.x)).map((t) => ({ x: t.x, multiplicity: t.multiplicity + 1 }));
  const ends = [-bound, ...turning.map((t) => t.x), bound];
  for (let i = 0; i + 1 < ends.length; i++) {
    let [a, b] = [ends[i], ends[i + 1]];
    if ((i > 0 && isZero(a)) || (i + 2 < ends.length && isZero(b))) continue;
    const sa = Math.sign(evalPoly(p, a));
    if (sa === 0 || sa === Math.sign(evalPoly(p, b))) continue;
    for (let k = 0; k < 200; k++) {
      const mid = (a + b) / 2;
      if (mid <= a || mid >= b) break;
      if (Math.sign(evalPoly(p, mid)) === sa) a = mid;
      else b = mid;
    }
    const x = Math.abs(evalPoly(p, a)) < Math.abs(evalPoly(p, b)) ? a : b;
    roots.push({ x, multiplicity: 1 });
  }
  return roots.sort((r, s) => r.x - s.x);
}

/** The coefficients of the one polynomial of degree below n through n points with different x. */
export function interpolate(points: readonly Point[]): number[] {
  const xs = points.map((q) => q[0]);
  const table = points.map((q) => q[1]);
  const n = points.length;
  if (n === 0) return [0];
  for (let j = 1; j < n; j++) for (let i = n - 1; i >= j; i--) table[i] = (table[i] - table[i - 1]) / (xs[i] - xs[i - j]);
  let p: number[] = [table[n - 1]];
  for (let i = n - 2; i >= 0; i--) {
    p = multiply(p, [-xs[i], 1]);
    p[0] += table[i];
  }
  return p;
}

/**
 * Evaluate the same interpolating polynomial without expanding it (the barycentric formula), which
 * stays accurate for many points where the expanded coefficients would cancel badly.
 */
export function interpolant(points: readonly Point[]): Fn {
  const w = points.map(([xi], i) => points.reduce((prod, [xj], j) => (i === j ? prod : prod / (xi - xj)), 1));
  return (x) => {
    let top = 0;
    let bottom = 0;
    for (let i = 0; i < points.length; i++) {
      const [xi, yi] = points[i];
      if (x === xi) return yi;
      const t = w[i] / (x - xi);
      top += t * yi;
      bottom += t;
    }
    return top / bottom;
  };
}

/** Which way each arm of the graph goes, from the degree and leading coefficient alone. */
export function endBehaviour(p: Poly): { left: 'up' | 'down' | 'level'; right: 'up' | 'down' | 'level' } {
  const q = trim(p);
  const n = q.length - 1;
  if (n === 0) return { left: 'level', right: 'level' };
  const right = q[n] > 0 ? 'up' : 'down';
  return { right, left: n % 2 === 0 ? right : right === 'up' ? 'down' : 'up' };
}
