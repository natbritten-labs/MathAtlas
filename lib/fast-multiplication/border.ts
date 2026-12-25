/**
 * Approximate schemes: products whose coefficients contain ε and 1/ε, and whose sum is what we want plus an
 * error that shrinks with ε (border rank; Bini, Capovani, Romani and Lotti, 1979).
 */
import { fraction, plus, times, type Fraction } from './numbers';

/** A polynomial in ε and 1/ε with whole coefficients: exponent → coefficient. */
export type Laurent = ReadonlyMap<number, number>;
export const poly = (...terms: [coefficient: number, power: number][]): Laurent => {
  const m = new Map<number, number>();
  for (const [c, p] of terms) if (c) m.set(p, (m.get(p) ?? 0) + c);
  return m;
};
export function mulPoly(x: Laurent, y: Laurent): Laurent {
  const m = new Map<number, number>();
  for (const [p, a] of x) for (const [q, b] of y) m.set(p + q, (m.get(p + q) ?? 0) + a * b);
  for (const [p, c] of m) if (!c) m.delete(p);
  return m;
}
export function addPoly(x: Laurent, y: Laurent): Laurent {
  const m = new Map(x);
  for (const [p, c] of y) {
    const t = (m.get(p) ?? 0) + c;
    if (t) m.set(p, t);
    else m.delete(p);
  }
  return m;
}
export const evaluate = (x: Laurent, eps: number): number => [...x].reduce((s, [p, c]) => s + c * eps ** p, 0);
export function evaluateExactly(x: Laurent, eps: Fraction): Fraction {
  let s = fraction(0);
  for (const [p, c] of x) {
    const base = p < 0 ? fraction(eps.d, eps.n) : eps;
    let t = fraction(c);
    for (let k = 0; k < Math.abs(p); k++) t = times(t, base);
    s = plus(s, t);
  }
  return s;
}

export interface BorderScheme {
  dims: readonly [number, number, number];
  u: Laurent[][];
  v: Laurent[][];
  w: Laurent[][];
}

/** Every cell of the tensor a border scheme makes, as a polynomial in ε. */
export function borderTensor(s: BorderScheme): Laurent[] {
  const [da, db, dc] = s.dims;
  const out: Laurent[] = Array.from({ length: da * db * dc }, () => new Map());
  s.u.forEach((u, k) =>
    u.forEach((x, a) => x.size && s.v[k].forEach((y, b) => y.size && s.w[k].forEach((z, c) => {
      if (z.size) out[(a * db + b) * dc + c] = addPoly(out[(a * db + b) * dc + c], mulPoly(mulPoly(x, y), z));
    }))),
  );
  return out;
}

const O = poly();
const I = poly([1, 0]);
const E = poly([1, 1]);
const R = poly([1, -1]);

/**
 * The 2 × 2 × 2 tensor with ones at (1,0,0), (0,1,0), (0,0,1). Its rank is 3, but
 * [(e₀ + εe₁)⊗³ − e₀⊗³]/ε comes as close as you like with two terms.
 */
export const W_TARGET: readonly number[] = [0, 1, 1, 0, 1, 0, 0, 0];
export const W_SCHEME: BorderScheme = {
  dims: [2, 2, 2],
  u: [[I, E], [I, O]],
  v: [[I, E], [I, O]],
  w: [[R, I], [poly([-1, -1]), O]],
};

/** True when every cell tends to the target as ε → 0: no negative powers, and the constant term is right. */
export function tendsTo(cells: readonly Laurent[], target: readonly number[]): boolean {
  return cells.every((c, i) => [...c.keys()].every((p) => p >= 0) && (c.get(0) ?? 0) === target[i]);
}
/** The cells that are still wrong at a given ε, and by how much at most. */
export const worstError = (cells: readonly Laurent[], target: readonly number[], eps: number): number =>
  Math.max(...cells.map((c, i) => Math.abs(evaluate(c, eps) - target[i])));

/**
 * Schönhage's example (1981): k·n products of a column by a row (an outer product) and a dot product of
 * length (k − 1)(n − 1), which together need k·n + (k − 1)(n − 1) products, come within any ε of each other
 * with k·n + 1. Product (i, j) is (xᵢ + ε·u_ij)(y_j + ε·v_ij)(ε²·z_ij + w), and the extra one removes
 * (Σ xᵢ)(Σ y_j)·w. The u_ij in each row and column add to zero, and so do the v_ij, which is why the middle
 * terms cancel. Scaled by 1/ε², the whole sum is the two products plus terms carrying ε.
 */
export function schonhageProducts(k: number, n: number): number {
  return k * n + 1;
}
export const schonhageExact = (k: number, n: number) => k * n + (k - 1) * (n - 1);

/** The u_ij for free values f (a (k − 1) × (n − 1) grid): the last row and column make every line sum to zero. */
export function completeGrid(free: readonly (readonly number[])[], k: number, n: number): number[][] {
  const g = Array.from({ length: k }, (_, i) => Array.from({ length: n }, (_, j) => (i < k - 1 && j < n - 1 ? free[i][j] : 0)));
  for (let i = 0; i < k - 1; i++) g[i][n - 1] = -g[i].slice(0, n - 1).reduce((s, v) => s + v, 0);
  for (let j = 0; j < n; j++) g[k - 1][j] = -g.slice(0, k - 1).reduce((s, r) => s + r[j], 0);
  return g;
}

/**
 * Evaluate Schönhage's k·n + 1 products at numbers: x (length k), y (length n), the free parts of u and v,
 * and ε. Returns the k × n outer product and the dot product that the products give after dividing by ε²,
 * next to the true ones.
 */
export function schonhageAt(x: readonly number[], y: readonly number[], uFree: number[][], vFree: number[][], eps: number) {
  const [k, n] = [x.length, y.length];
  const u = completeGrid(uFree, k, n);
  const v = completeGrid(vFree, k, n);
  // The w part of each product and the z_ij part, divided by ε².
  let dot = -x.reduce((s, a) => s + a, 0) * y.reduce((s, b) => s + b, 0);
  const outer = x.map(() => y.map(() => 0));
  for (let i = 0; i < k; i++)
    for (let j = 0; j < n; j++) {
      const left = (x[i] + eps * u[i][j]) * (y[j] + eps * v[i][j]);
      dot += left;
      outer[i][j] = left;
    }
  const trueDot = u.flat().reduce((s, a, i) => s + a * v.flat()[i], 0);
  return { outer, dot: dot / (eps * eps), trueOuter: x.map((a) => y.map((b) => a * b)), trueDot, u, v };
}

/**
 * Coppersmith and Winograd's easy tensor for a given q: with indices 0 … q, ones at (0, i, i), (i, 0, i) and
 * (i, i, 0) for i = 1 … q. Three products of size q, overlapping in the index 0.
 */
export function cwTarget(q: number): number[] {
  const d = q + 1;
  const t = new Array<number>(d ** 3).fill(0);
  for (let i = 1; i <= q; i++) {
    t[(0 * d + i) * d + i] = 1;
    t[(i * d + 0) * d + i] = 1;
    t[(i * d + i) * d + 0] = 1;
  }
  return t;
}

/**
 * Its border rank is q + 2. Divided by ε³:
 * Σᵢ ε(x₀ + εxᵢ)(y₀ + εyᵢ)(z₀ + εzᵢ) − (x₀ + ε²Σxᵢ)(y₀ + ε²Σyᵢ)(z₀ + ε²Σzᵢ) + (1 − qε)x₀y₀z₀ = ε³T + O(ε⁴).
 */
export function cwScheme(q: number): BorderScheme {
  const d = q + 1;
  const unit = (i: number, p: Laurent) => Array.from({ length: d }, (_, j) => (j === i ? p : O));
  const mixed = (i: number) => Array.from({ length: d }, (_, j) => (j === 0 ? I : j === i ? E : O));
  const wide = Array.from({ length: d }, (_, j) => (j === 0 ? I : poly([1, 2])));
  const u: Laurent[][] = [];
  const v: Laurent[][] = [];
  const w: Laurent[][] = [];
  for (let i = 1; i <= q; i++) {
    u.push(mixed(i));
    v.push(mixed(i));
    w.push(mixed(i).map((x) => mulPoly(x, poly([1, -2]))));
  }
  u.push(wide);
  v.push(wide);
  w.push(wide.map((x) => mulPoly(x, poly([-1, -3]))));
  u.push(unit(0, I));
  v.push(unit(0, I));
  w.push(unit(0, poly([1, -3], [-q, -2])));
  return { dims: [d, d, d], u, v, w };
}
