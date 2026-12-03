/**
 * Hodge numbers h^{p,q}: how the cohomology of a smooth projective variety of complex dimension n
 * splits by type. A diamond is stored as `h[p][q]` for 0 ≤ p, q ≤ n.
 *
 * Formulas: curves of genus g; projective space; abelian varieties (h^{p,q} = C(g,p)·C(g,q));
 * smooth hypersurfaces of degree d in P^{n+1}, where the only interesting row is the middle one and
 * its primitive part is counted by monomials in the Jacobian ring of the Fermat hypersurface
 * (Griffiths): h^{n−q,q}_prim = the number of monomials of degree (q + 1)d − (n + 2) in n + 2 variables
 * with every exponent at most d − 2; and products (Künneth). From a diamond: Betti numbers, the Euler
 * characteristic, the signature (Hodge index theorem) and h^{p,p}, the room for Hodge classes.
 */

export type Diamond = number[][];

const zeros = (n: number): Diamond => Array.from({ length: n + 1 }, () => new Array(n + 1).fill(0));

/** The complex dimension of the variety a diamond describes. */
export function dimension(h: Diamond): number {
  return h.length - 1;
}

export function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

/** A point. */
export function pointDiamond(): Diamond {
  return [[1]];
}

/** A smooth projective curve of genus g: h^{0,0} = h^{1,1} = 1, h^{1,0} = h^{0,1} = g. */
export function curveDiamond(g: number): Diamond {
  return [
    [1, g],
    [g, 1],
  ];
}

/** Complex projective space Pⁿ: a one on the diagonal and nothing else. */
export function projectiveSpaceDiamond(n: number): Diamond {
  const h = zeros(n);
  for (let p = 0; p <= n; p++) h[p][p] = 1;
  return h;
}

/** An abelian variety (a complex torus that is projective) of dimension g: h^{p,q} = C(g,p)·C(g,q). */
export function abelianDiamond(g: number): Diamond {
  const h = zeros(g);
  for (let p = 0; p <= g; p++) for (let q = 0; q <= g; q++) h[p][q] = binomial(g, p) * binomial(g, q);
  return h;
}

/** The number of ways to write `total` as a sum of `count` integers each between 0 and `max`. */
export function boundedCompositions(total: number, count: number, max: number): number {
  if (total < 0 || max < 0) return total === 0 && count === 0 ? 1 : 0;
  let ways = new Array(total + 1).fill(0);
  ways[0] = 1;
  for (let i = 0; i < count; i++) {
    const next = new Array(total + 1).fill(0);
    for (let s = 0; s <= total; s++) {
      if (ways[s] === 0) continue;
      for (let e = 0; e <= max && s + e <= total; e++) next[s + e] += ways[s];
    }
    ways = next;
  }
  return ways[total];
}

/**
 * A smooth hypersurface of degree d ≥ 1 in P^{n+1} (complex dimension n ≥ 0). Off the middle row it
 * looks like projective space (Lefschetz hyperplane theorem); the middle row is counted by Griffiths'
 * residue description. Degree 1 is Pⁿ itself, degree 2 a quadric.
 */
export function hypersurfaceDiamond(n: number, d: number): Diamond {
  if (!Number.isInteger(n) || n < 0 || !Number.isInteger(d) || d < 1) throw new Error('need n ≥ 0 and d ≥ 1');
  const h = projectiveSpaceDiamond(n);
  for (let q = 0; q <= n; q++) {
    const p = n - q;
    const primitive = boundedCompositions((q + 1) * d - (n + 2), n + 2, d - 2);
    h[p][q] = primitive + (p === q ? 1 : 0);
  }
  return h;
}

/** The diamond of a product X × Y (Künneth): h^{p,q}(X×Y) = Σ h^{a,b}(X)·h^{p−a,q−b}(Y). */
export function productDiamond(x: Diamond, y: Diamond): Diamond {
  const n = dimension(x) + dimension(y);
  const h = zeros(n);
  for (let a = 0; a < x.length; a++)
    for (let b = 0; b < x.length; b++)
      for (let c = 0; c < y.length; c++) for (let d = 0; d < y.length; d++) h[a + c][b + d] += x[a][b] * y[c][d];
  return h;
}

/** Betti numbers b_k = Σ_{p+q=k} h^{p,q}, for k = 0 … 2n. */
export function bettiNumbers(h: Diamond): number[] {
  const n = dimension(h);
  const b = new Array(2 * n + 1).fill(0);
  for (let p = 0; p <= n; p++) for (let q = 0; q <= n; q++) b[p + q] += h[p][q];
  return b;
}

/** The Euler characteristic Σ (−1)^k b_k. */
export function eulerCharacteristicOf(h: Diamond): number {
  return bettiNumbers(h).reduce((s, b, k) => s + (k % 2 === 0 ? b : -b), 0);
}

/**
 * The signature of the intersection form on the middle cohomology, for even complex dimension:
 * σ = Σ_{p,q} (−1)^q h^{p,q} (Hodge index theorem). Null in odd dimension, where there is no such form.
 */
export function signature(h: Diamond): number | null {
  const n = dimension(h);
  if (n % 2 !== 0) return null;
  let s = 0;
  for (let p = 0; p <= n; p++) for (let q = 0; q <= n; q++) s += (q % 2 === 0 ? 1 : -1) * h[p][q];
  return s;
}

/** Whether h^{p,q} = h^{q,p} (complex conjugation) and h^{p,q} = h^{n−p,n−q} (Serre duality) hold. */
export function hasHodgeSymmetry(h: Diamond): boolean {
  const n = dimension(h);
  for (let p = 0; p <= n; p++)
    for (let q = 0; q <= n; q++) if (h[p][q] !== h[q][p] || h[p][q] !== h[n - p][n - q]) return false;
  return true;
}

/**
 * The row of the diamond in degree k (the numbers h^{k,0}, h^{k−1,1}, …, h^{0,k} that add up to b_k),
 * for drawing; entries outside the diamond are left out.
 */
export function diamondRow(h: Diamond, k: number): { p: number; q: number; value: number }[] {
  const n = dimension(h);
  const row: { p: number; q: number; value: number }[] = [];
  for (let p = Math.min(k, n); p >= 0; p--) {
    const q = k - p;
    if (q >= 0 && q <= n) row.push({ p, q, value: h[p][q] });
  }
  return row;
}

/** Named diamonds the lessons refer to. */
export const NAMED_DIAMONDS = {
  /** a quartic surface in P³, the classic K3 surface */
  k3: () => hypersurfaceDiamond(2, 4),
  /** a cubic surface: P² blown up at six points */
  cubicSurface: () => hypersurfaceDiamond(2, 3),
  /** the quintic threefold of string theory */
  quinticThreefold: () => hypersurfaceDiamond(3, 5),
  /** an elliptic curve */
  ellipticCurve: () => curveDiamond(1),
} as const;
