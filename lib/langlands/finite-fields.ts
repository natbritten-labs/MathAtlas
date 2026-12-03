/**
 * Elliptic curves over finite fields: the lesson "Counting Points on Curves".
 *
 *  - the group E(F_p) as a product Z/m × Z/n of two cyclic groups, and the
 *    line through two points modulo p (the chord and tangent rule made visible);
 *  - arithmetic in F_(p²) and F_(p³), as polynomials modulo an irreducible
 *    one, and exhaustive point counts over those fields;
 *  - the roots α, β of T² − a_pT + p, the counts they predict over every
 *    extension, and the zeta function that packages them;
 *  - the census of every curve y² = x³ + ax + b modulo p, for Hasse's interval.
 */

import { invmod, mod, quadraticCharacterTable } from './arith';
import { addPoints, discriminant, listPoints, negatePoint, type Curve, type Point } from './elliptic';

type AffinePoint = { x: number; y: number };

// ---------------------------------------------------------------------------
// The group E(F_p)
// ---------------------------------------------------------------------------

export interface GroupStructure {
  /** #E(F_p), counting the point at infinity. */
  order: number;
  /** E(F_p) ≅ Z/m × Z/n with m dividing n. */
  m: number;
  n: number;
  /** The points, with the point at infinity first (as `listPoints` returns them). */
  points: Point[];
  /** The order of each point, in the same order as `points`. */
  orders: number[];
  /** A point of the largest order n. */
  generator: Point;
}

function sameAffine(P: Point, Q: Point): boolean {
  if (P === null || Q === null) return P === Q;
  return P.x === Q.x && P.y === Q.y;
}

/**
 * The structure of E(F_p) for a prime p of good reduction. The group is a
 * product of at most two cyclic groups, so it is Z/m × Z/n where n is the
 * largest order of any point and m = #E(F_p) / n.
 */
export function groupStructure(E: Curve, p: number): GroupStructure {
  if (mod(discriminant(E), p) === 0) throw new Error(`Bad reduction at ${p}`);
  const points = listPoints(E, p);
  const order = points.length;
  const key = (P: Point) => (P === null ? -1 : P.x * p + P.y);
  const known = new Map<number, number>([[-1, 1]]);
  let n = 1;
  let generator: Point = null;
  for (const P of points) {
    if (known.has(key(P))) continue;
    // Walk P, 2P, 3P, … back to the identity, remembering the multiples.
    const multiples: Point[] = [];
    let Q: Point = P;
    while (Q !== null) {
      multiples.push(Q);
      Q = addPoints(E, Q, P, p);
    }
    const ord = multiples.length + 1;
    // The multiple jP has order ord / gcd(j, ord).
    for (let j = 1; j <= multiples.length; j++) {
      let [a, b] = [j, ord];
      while (b !== 0) [a, b] = [b, a % b];
      known.set(key(multiples[j - 1]), ord / a);
    }
    if (ord > n) {
      n = ord;
      generator = P;
    }
  }
  const orders = points.map((P) => known.get(key(P)) as number);
  return { order, m: order / n, n, points, orders, generator };
}

/** "Z/5" or "Z/2 × Z/8": the group as displayed. */
export function groupLabel(m: number, n: number): string {
  return m === 1 ? `Z/${n}` : `Z/${m} × Z/${n}`;
}

/** A line in the plane over F_p: y = slope·x + intercept, or the vertical line x = constant. */
export type ModLine = { kind: 'sloped'; slope: number; intercept: number } | { kind: 'vertical'; x: number };

/**
 * The line through P and Q modulo p (the tangent to the curve when P = Q).
 * A line through the point at infinity is vertical. Returns null only when
 * both points are the point at infinity.
 */
export function lineThrough(E: Curve, P: Point, Q: Point, p: number): ModLine | null {
  if (P === null && Q === null) return null;
  if (P === null) return { kind: 'vertical', x: (Q as AffinePoint).x };
  if (Q === null) return { kind: 'vertical', x: P.x };
  let slope: number;
  if (P.x === Q.x) {
    if (!sameAffine(P, Q)) return { kind: 'vertical', x: P.x };
    const den = invmod(mod(2 * P.y + E.a1 * P.x + E.a3, p), p);
    if (den === null) return { kind: 'vertical', x: P.x };
    slope = mod(mod(3 * P.x * P.x + 2 * E.a2 * P.x + E.a4 - E.a1 * P.y, p) * den, p);
  } else {
    const den = invmod(mod(Q.x - P.x, p), p) as number;
    slope = mod(mod(Q.y - P.y, p) * den, p);
  }
  return { kind: 'sloped', slope, intercept: mod(P.y - slope * P.x, p) };
}

/** The p grid points on a line modulo p. */
export function linePoints(line: ModLine, p: number): AffinePoint[] {
  const pts: AffinePoint[] = [];
  for (let t = 0; t < p; t++) {
    pts.push(line.kind === 'vertical' ? { x: line.x, y: t } : { x: t, y: mod(line.slope * t + line.intercept, p) });
  }
  return pts;
}

export function onLine(line: ModLine, P: AffinePoint, p: number): boolean {
  if (line.kind === 'vertical') return P.x === line.x;
  return mod(line.slope * P.x + line.intercept - P.y, p) === 0;
}

/** The third point where the line through P and Q meets the curve: −(P + Q). */
export function thirdPoint(E: Curve, P: Point, Q: Point, p: number): Point {
  return negatePoint(E, addPoints(E, P, Q, p), p);
}

/**
 * The value F(x, y) = y² + a₁xy + a₃y − (x³ + a₂x² + a₄x + a₆) at a pair of
 * whole numbers. A grid point solves the equation modulo p exactly when p
 * divides this number.
 */
export function curveValue(E: Curve, x: number, y: number): number {
  return y * y + E.a1 * x * y + E.a3 * y - (((x + E.a2) * x + E.a4) * x + E.a6);
}

/**
 * Singular points of the reduced equation modulo p: points on it where both
 * partial derivatives vanish. There is one exactly when p divides the
 * discriminant, and then the group law breaks down there.
 */
export function singularPoints(E: Curve, p: number): AffinePoint[] {
  const out: AffinePoint[] = [];
  for (let x = 0; x < p; x++) {
    for (let y = 0; y < p; y++) {
      if (mod(curveValue(E, x, y), p) !== 0) continue;
      const dx = mod(E.a1 * y - (3 * x * x + 2 * E.a2 * x + E.a4), p);
      const dy = mod(2 * y + E.a1 * x + E.a3, p);
      if (dx === 0 && dy === 0) out.push({ x, y });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// The fields F_(p²) and F_(p³)
// ---------------------------------------------------------------------------

/**
 * The field with q = p^k elements, as polynomials in t of degree below k
 * with coefficients modulo p, multiplied modulo an irreducible polynomial.
 * An element c₀ + c₁t + c₂t² is stored as the whole number c₀ + c₁p + c₂p²,
 * so 0 … p − 1 are the elements of F_p itself.
 */
export interface ExtensionField {
  p: number;
  k: number;
  q: number;
  /** The irreducible polynomial, monic, constant term first (length k + 1). */
  modulus: number[];
  add(a: number, b: number): number;
  sub(a: number, b: number): number;
  neg(a: number): number;
  mul(a: number, b: number): number;
  pow(a: number, e: number): number;
  /** The inverse of a, or null for a = 0. */
  inv(a: number): number | null;
  /** The Frobenius map a → a^p. */
  frobenius(a: number): number;
  coefficients(a: number): number[];
  element(coefficients: readonly number[]): number;
}

/**
 * The first monic polynomial of degree k (2 or 3) with no root modulo p, in
 * dictionary order of its coefficients. In these degrees, no root means
 * irreducible.
 */
export function irreduciblePolynomial(p: number, k: number): number[] {
  if (k !== 2 && k !== 3) throw new Error('Only degrees 2 and 3 are supported');
  const total = p ** k;
  for (let code = 1; code < total; code++) {
    const f: number[] = [];
    let c = code;
    for (let i = 0; i < k; i++) {
      f.push(c % p);
      c = Math.floor(c / p);
    }
    f.push(1);
    let hasRoot = false;
    for (let x = 0; x < p && !hasRoot; x++) {
      let v = 0;
      for (let i = k; i >= 0; i--) v = (v * x + f[i]) % p;
      if (v === 0) hasRoot = true;
    }
    if (!hasRoot) return f;
  }
  throw new Error('No irreducible polynomial found');
}

export function extensionField(p: number, k: number): ExtensionField {
  const modulus = irreduciblePolynomial(p, k);
  const q = p ** k;
  // digits[i][a] is the coefficient of t^i in the element a.
  const digits: Int32Array[] = [];
  for (let i = 0; i < k; i++) {
    const d = new Int32Array(q);
    const place = p ** i;
    for (let a = 0; a < q; a++) d[a] = Math.floor(a / place) % p;
    digits.push(d);
  }
  const places = Array.from({ length: k }, (_, i) => p ** i);
  const scratch = new Float64Array(2 * k - 1);

  const add = (a: number, b: number) => {
    let out = 0;
    for (let i = 0; i < k; i++) out += ((digits[i][a] + digits[i][b]) % p) * places[i];
    return out;
  };
  const neg = (a: number) => {
    let out = 0;
    for (let i = 0; i < k; i++) out += ((p - digits[i][a]) % p) * places[i];
    return out;
  };
  const sub = (a: number, b: number) => {
    let out = 0;
    for (let i = 0; i < k; i++) out += ((digits[i][a] - digits[i][b] + p) % p) * places[i];
    return out;
  };
  const mul = (a: number, b: number) => {
    scratch.fill(0);
    for (let i = 0; i < k; i++) {
      const ai = digits[i][a];
      if (ai === 0) continue;
      for (let j = 0; j < k; j++) scratch[i + j] += ai * digits[j][b];
    }
    // Replace t^i (i ≥ k) using t^k = −(m₀ + m₁t + … + m_(k−1)t^(k−1)).
    for (let i = 2 * k - 2; i >= k; i--) {
      const top = scratch[i] % p;
      if (top === 0) continue;
      for (let j = 0; j < k; j++) scratch[i - k + j] += (p - modulus[j]) * top;
    }
    let out = 0;
    for (let i = 0; i < k; i++) out += (scratch[i] % p) * places[i];
    return out;
  };
  const pow = (a: number, e: number) => {
    let result = 1;
    let base = a;
    let n = e;
    while (n > 0) {
      if (n % 2 === 1) result = mul(result, base);
      base = mul(base, base);
      n = Math.floor(n / 2);
    }
    return result;
  };

  return {
    p,
    k,
    q,
    modulus,
    add,
    sub,
    neg,
    mul,
    pow,
    inv: (a) => (a === 0 ? null : pow(a, q - 2)),
    frobenius: (a) => pow(a, p),
    coefficients: (a) => digits.map((d) => d[a]),
    element: (coefficients) => coefficients.reduce((sum, c, i) => sum + mod(c, p) * places[i], 0),
  };
}

/**
 * An exhaustive, resumable count of the points of E over an extension field:
 * every pair (x, y) of field elements is tried in the equation.
 */
export interface PointCounter {
  field: ExtensionField;
  /** How many values of x have been dealt with (out of field.q). */
  xDone: number;
  /** Points found so far, including the point at infinity. */
  count: number;
  /** For each x already tried, how many y solve the equation (0, 1 or 2). */
  perX: Uint8Array;
  /** Pairs (x, y) tried so far. */
  pairsTried: number;
  /**
   * Try every y for up to `maxX` more values of x, stopping early after
   * `budgetMs`. Returns true while there is more to do.
   */
  step(maxX: number, budgetMs?: number): boolean;
}

export function createPointCounter(E: Curve, field: ExtensionField): PointCounter {
  const { p, q, add, mul } = field;
  const a1 = mod(E.a1, p);
  const a2 = mod(E.a2, p);
  const a3 = mod(E.a3, p);
  const a4 = mod(E.a4, p);
  const a6 = mod(E.a6, p);
  const counter: PointCounter = {
    field,
    xDone: 0,
    count: 1,
    perX: new Uint8Array(q),
    pairsTried: 0,
    step(maxX, budgetMs = Infinity) {
      const start = budgetMs === Infinity ? 0 : performance.now();
      let done = 0;
      while (counter.xDone < q && done < maxX) {
        const x = counter.xDone;
        // Right side x³ + a₂x² + a₄x + a₆ by Horner's rule; left side y(y + a₁x + a₃).
        const rhs = add(mul(add(mul(add(x, a2), x), a4), x), a6);
        const c = add(mul(a1, x), a3);
        let hits = 0;
        for (let y = 0; y < q; y++) {
          if (mul(y, add(y, c)) === rhs) hits++;
        }
        counter.perX[x] = hits;
        counter.count += hits;
        counter.pairsTried += q;
        counter.xDone++;
        done++;
        if (budgetMs !== Infinity && performance.now() - start > budgetMs) break;
      }
      return counter.xDone < q;
    },
  };
  return counter;
}

/** #E(F_(p^k)) by trying every pair (x, y), plus one for the point at infinity. */
export function countPointsBruteForce(E: Curve, field: ExtensionField): number {
  const counter = createPointCounter(E, field);
  counter.step(Infinity);
  return counter.count;
}

// ---------------------------------------------------------------------------
// Frobenius eigenvalues, the tower of counts, and the zeta function
// ---------------------------------------------------------------------------

export interface Complex {
  re: number;
  im: number;
}

/** The largest whole number t with |t| ≤ 2√p. */
export function hasseBound(p: number): number {
  let t = Math.floor(2 * Math.sqrt(p));
  while (t * t > 4 * p) t--;
  while ((t + 1) * (t + 1) <= 4 * p) t++;
  return t;
}

/** |a_p| / 2√p: at most 1 by Hasse's theorem. */
export function hasseRatio(ap: number, p: number): number {
  return Math.abs(ap) / (2 * Math.sqrt(p));
}

/**
 * The root α of T² − a_pT + p in the upper half-plane (the other is its
 * conjugate β). Requires |a_p| ≤ 2√p, which is Hasse's theorem.
 */
export function frobeniusRoot(p: number, ap: number): Complex & { angle: number } {
  const d = 4 * p - ap * ap;
  if (d < 0) throw new Error('a_p is outside the Hasse interval');
  const re = ap / 2;
  const im = Math.sqrt(d) / 2;
  return { re, im, angle: Math.atan2(im, re) };
}

/** α^k, from the angle of α: modulus p^(k/2), argument kθ. */
export function frobeniusPower(p: number, ap: number, k: number): Complex {
  const { angle } = frobeniusRoot(p, ap);
  const r = p ** (k / 2);
  return { re: r * Math.cos(k * angle), im: r * Math.sin(k * angle) };
}

/** s_k = α^k + β^k for k = 0 … maxK, exactly, from s_k = a_p s_(k−1) − p s_(k−2). */
export function powerSums(p: number, ap: number, maxK: number): bigint[] {
  const P = BigInt(p);
  const A = BigInt(ap);
  const s: bigint[] = [BigInt(2), A];
  for (let k = 2; k <= maxK; k++) s.push(A * s[k - 1] - P * s[k - 2]);
  return s.slice(0, maxK + 1);
}

/**
 * The predicted counts N_k = p^k + 1 − (α^k + β^k) for k = 0 … maxK, exactly
 * (index k; N₀ = 0). Only a_p goes in.
 */
export function extensionCounts(p: number, ap: number, maxK: number): bigint[] {
  const s = powerSums(p, ap, maxK);
  const out: bigint[] = [];
  let pk = BigInt(1);
  for (let k = 0; k <= maxK; k++) {
    out.push(pk + BigInt(1) - s[k]);
    pk *= BigInt(p);
  }
  return out;
}

/**
 * Power-series coefficients z₀ … z_terms of Z(T) = exp(Σ N_k T^k / k), from
 * counts indexed by k (counts[0] is ignored). Uses T·Z′ = Z · Σ N_k T^k, so
 * n·z_n = Σ_(k=1…n) N_k z_(n−k). The coefficient z_n depends only on
 * N₁ … N_n. Throws if a division is not exact, which cannot happen for the
 * counts of a real curve.
 */
export function zetaSeriesFromCounts(counts: readonly bigint[], terms: number): bigint[] {
  if (counts.length <= terms) throw new Error('Not enough counts');
  const z: bigint[] = [BigInt(1)];
  for (let n = 1; n <= terms; n++) {
    let sum = BigInt(0);
    for (let k = 1; k <= n; k++) sum += counts[k] * z[n - k];
    if (sum % BigInt(n) !== BigInt(0)) throw new Error(`Coefficient ${n} is not a whole number`);
    z.push(sum / BigInt(n));
  }
  return z;
}

/**
 * Power-series coefficients z₀ … z_terms of the rational function
 * (1 − a_pT + pT²) / ((1 − T)(1 − pT)).
 */
export function zetaSeriesRational(p: number, ap: number, terms: number): bigint[] {
  const P = BigInt(p);
  const A = BigInt(ap);
  // h_n = 1 + p + … + p^n are the coefficients of 1 / ((1 − T)(1 − pT)).
  const h: bigint[] = [];
  let pk = BigInt(1);
  let run = BigInt(0);
  for (let n = 0; n <= terms; n++) {
    run += pk;
    h.push(run);
    pk *= P;
  }
  const z: bigint[] = [];
  for (let n = 0; n <= terms; n++) {
    z.push(h[n] - (n >= 1 ? A * h[n - 1] : BigInt(0)) + (n >= 2 ? P * h[n - 2] : BigInt(0)));
  }
  return z;
}

// ---------------------------------------------------------------------------
// Hasse's interval
// ---------------------------------------------------------------------------

export interface TraceRecord {
  p: number;
  ap: number;
  /** True when p divides the discriminant. */
  bad: boolean;
}

export interface TraceSummary {
  /** Primes of good reduction among the records. */
  good: number;
  /** The largest |a_p| / 2√p at a good prime, and the prime where it occurs. */
  maxRatio: number;
  maxAt: number;
  /** Good primes p ≥ 5 with a_p = 0. */
  supersingular: number;
  /** Good primes with |a_p| > 2√p: none, by Hasse's theorem. */
  violations: number;
}

export function summariseTraces(records: Iterable<TraceRecord>): TraceSummary {
  const out: TraceSummary = { good: 0, maxRatio: 0, maxAt: 0, supersingular: 0, violations: 0 };
  for (const r of records) {
    if (r.bad) continue;
    out.good++;
    const ratio = hasseRatio(r.ap, r.p);
    if (ratio > out.maxRatio) {
      out.maxRatio = ratio;
      out.maxAt = r.p;
    }
    if (r.ap === 0 && r.p >= 5) out.supersingular++;
    if (r.ap * r.ap > 4 * r.p) out.violations++;
  }
  return out;
}

/**
 * A resumable census of every elliptic curve y² = x³ + ax + b modulo a prime
 * p ≥ 5: how many of the pairs (a, b) with 4a³ + 27b² ≠ 0 give each point
 * count N. `counts[N − lo]` is the number of pairs with exactly N points.
 */
export interface CurveCensus {
  p: number;
  /** The Hasse interval of whole numbers: lo = p + 1 − ⌊2√p⌋ to hi = p + 1 + ⌊2√p⌋. */
  lo: number;
  hi: number;
  counts: Int32Array;
  /** Pairs whose count fell outside the interval: always zero. */
  outside: number;
  /** Non-singular pairs (a, b) counted so far. */
  curves: number;
  /** Values of a dealt with so far (out of p). */
  aDone: number;
  /** Handle up to `maxA` more values of a. Returns true while there is more to do. */
  step(maxA: number): boolean;
}

export function createCurveCensus(p: number): CurveCensus {
  if (p < 5) throw new Error('The census needs p ≥ 5');
  const bound = hasseBound(p);
  const lo = p + 1 - bound;
  const hi = p + 1 + bound;
  const chi = quadraticCharacterTable(p);
  const cubes = new Int32Array(p);
  for (let x = 0; x < p; x++) cubes[x] = (((x * x) % p) * x) % p;
  const g = new Int32Array(p);
  const census: CurveCensus = {
    p,
    lo,
    hi,
    counts: new Int32Array(hi - lo + 1),
    outside: 0,
    curves: 0,
    aDone: 0,
    step(maxA) {
      let done = 0;
      while (census.aDone < p && done < maxA) {
        const a = census.aDone;
        for (let x = 0; x < p; x++) g[x] = (cubes[x] + a * x) % p;
        const fourA3 = (4 * cubes[a]) % p;
        for (let b = 0; b < p; b++) {
          if ((fourA3 + 27 * ((b * b) % p)) % p === 0) continue;
          let sum = 0;
          for (let x = 0; x < p; x++) {
            const v = g[x] + b;
            sum += chi[v >= p ? v - p : v];
          }
          const N = p + 1 + sum;
          if (N < lo || N > hi) census.outside++;
          else census.counts[N - lo]++;
          census.curves++;
        }
        census.aDone++;
        done++;
      }
      return census.aDone < p;
    },
  };
  return census;
}

/** The whole numbers in the Hasse interval that no curve y² = x³ + ax + b attains. */
export function missingCounts(census: CurveCensus): number[] {
  const missing: number[] = [];
  for (let i = 0; i < census.counts.length; i++) if (census.counts[i] === 0) missing.push(census.lo + i);
  return missing;
}
