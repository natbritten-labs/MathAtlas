/**
 * Hecke operators on level 1 modular forms, and Ramanujan's τ.
 *
 * Three views of the same operators:
 *  - geometry: T_n sums a function of lattices over the sublattices of index
 *    n, listed here in Hermite normal form;
 *  - algebra: on a q-expansion Σ a(m) q^m of weight k,
 *    (T_n f)(m) = Σ_{d | gcd(m, n)} d^(k−1) a(mn/d²);
 *  - linear algebra: the matrix of T_n on a space of cusp forms, its
 *    characteristic polynomial and its eigenforms.
 *
 * Coefficients are exact BigInts throughout (the repo targets ES2017, so
 * BigInt(2) rather than a literal).
 */
import { factorize, gcd } from './arith';
import { type BigSeries, bigMul, bigZeros, deltaSeries, eisenstein } from './qseries';

const B0 = BigInt(0);
const B1 = BigInt(1);

// ---------------------------------------------------------------------------
// Sublattices of Z²
// ---------------------------------------------------------------------------

/**
 * A sublattice of Z² in Hermite normal form: it is spanned by the rows
 * (a, b) and (0, d), with a, d > 0 and 0 ≤ b < d. Its index is a·d. In a
 * lattice with basis ω₁, ω₂ the same sublattice is spanned by a·ω₁ + b·ω₂
 * and d·ω₂.
 */
export interface Sublattice {
  a: number;
  b: number;
  d: number;
}

/** Every sublattice of Z² of index n, each exactly once. There are σ₁(n). */
export function sublatticesOfIndex(n: number): Sublattice[] {
  const out: Sublattice[] = [];
  if (!Number.isInteger(n) || n < 1) return out;
  for (let d = 1; d <= n; d++) {
    if (n % d !== 0) continue;
    for (let b = 0; b < d; b++) out.push({ a: n / d, b, d });
  }
  return out;
}

export function sublatticeIndex(s: Sublattice): number {
  return s.a * s.d;
}

/** Whether the point x·ω₁ + y·ω₂ of the parent lattice lies in the sublattice. */
export function inSublattice(s: Sublattice, x: number, y: number): boolean {
  if (x % s.a !== 0) return false;
  const i = x / s.a;
  return (((y - i * s.b) % s.d) + s.d) % s.d === 0;
}

/** σ₁(n), the sum of the divisors of n. */
export function sigma1(n: number): number {
  let total = 0;
  for (let d = 1; d <= n; d++) if (n % d === 0) total += d;
  return total;
}

// ---------------------------------------------------------------------------
// Hecke operators on q-expansions
// ---------------------------------------------------------------------------

/**
 * The Hecke operator T_n on a level 1 form of weight k:
 * (T_n f)(m) = Σ_{d | gcd(m, n)} d^(k−1) a(mn/d²). For a prime p this is
 * a(pm) + p^(k−1) a(m/p). The result is known up to q^⌊maxExp / n⌋.
 */
export function heckeTn(f: BigSeries, n: number, weight: number): BigSeries {
  const maxExp = Math.floor((f.length - 1) / n);
  const out = bigZeros(maxExp);
  const divs: Array<[number, bigint]> = [];
  for (let d = 1; d <= n; d++) {
    if (n % d === 0) divs.push([d, BigInt(d) ** BigInt(weight - 1)]);
  }
  for (let m = 0; m <= maxExp; m++) {
    let acc = B0;
    for (const [d, dk] of divs) {
      if (m % d !== 0) continue;
      acc += dk * f[(m / d) * (n / d)];
    }
    out[m] = acc;
  }
  return out;
}

/** The two pieces of (T_p f)(m) for a prime p, kept apart for display. */
export interface HeckeRow {
  m: number;
  /** a(m), the coefficient before the operator is applied. */
  original: bigint;
  /** a(pm): every p-th coefficient, pulled forward. */
  sampled: bigint;
  /** p^(k−1) a(m/p), or null when p does not divide m. */
  shifted: bigint | null;
  /** Their sum, (T_p f)(m). */
  result: bigint;
}

export function heckeRows(f: BigSeries, p: number, weight: number, count: number, from = 0): HeckeRow[] {
  const pk = BigInt(p) ** BigInt(weight - 1);
  const rows: HeckeRow[] = [];
  for (let m = from; m < from + count && p * m < f.length; m++) {
    const shifted = m % p === 0 ? pk * f[m / p] : null;
    rows.push({ m, original: f[m], sampled: f[p * m], shifted, result: f[p * m] + (shifted ?? B0) });
  }
  return rows;
}

/**
 * If g = λ·f as far as both series are known, the whole number λ; null if g
 * is not a whole-number multiple of f.
 */
export function eigenvalueOf(f: BigSeries, g: BigSeries): bigint | null {
  const len = Math.min(f.length, g.length);
  let lambda: bigint | null = null;
  for (let m = 0; m < len; m++) {
    if (f[m] === B0) continue;
    if (g[m] % f[m] !== B0) return null;
    lambda = g[m] / f[m];
    break;
  }
  if (lambda === null) return null;
  for (let m = 0; m < len; m++) if (g[m] !== lambda * f[m]) return null;
  return lambda;
}

// ---------------------------------------------------------------------------
// Spaces of cusp forms
// ---------------------------------------------------------------------------

function bigPow(f: BigSeries, e: number, maxExp: number): BigSeries {
  let out = bigZeros(maxExp);
  out[0] = B1;
  for (let i = 0; i < e; i++) out = bigMul(out, f, maxExp);
  return out;
}

/** One basis vector Δ^j E₄^a E₆^b of a space of cusp forms; it starts at q^j. */
export interface CuspBasisVector {
  j: number;
  a: number;
  b: number;
  label: string;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function superscriptDigits(e: number): string {
  return String(e).split('').map((c) => SUPERSCRIPT[Number(c)]).join('');
}
function power(base: string, e: number): string {
  if (e === 0) return '';
  if (e === 1) return base;
  return base + superscriptDigits(e);
}

/**
 * A basis of S_k (level 1 cusp forms of weight k) made of monomials
 * Δ^j E₄^a E₆^b with j = 1 … dim S_k and b = 0 or 1. The j-th vector is
 * q^j + …, so the basis is triangular. For weight 24 it is ΔE₄³, Δ².
 */
export function cuspBasis(weight: number): CuspBasisVector[] {
  const out: CuspBasisVector[] = [];
  if (!Number.isInteger(weight) || weight % 2 !== 0) return out;
  for (let j = 1; 12 * j <= weight; j++) {
    const rest = weight - 12 * j;
    if (rest === 2) break;
    const b = rest % 4 === 0 ? 0 : 1;
    const a = (rest - 6 * b) / 4;
    out.push({ j, a, b, label: power('Δ', j) + power('E₄', a) + power('E₆', b) });
  }
  return out;
}

/** The q-expansions of the vectors of `cuspBasis(weight)` up to q^maxExp. */
export function cuspBasisSeries(weight: number, maxExp: number): BigSeries[] {
  const delta = deltaSeries(maxExp);
  const e4 = eisenstein(4, maxExp);
  const e6 = eisenstein(6, maxExp);
  return cuspBasis(weight).map(({ j, a, b }) => {
    let s = bigPow(delta, j, maxExp);
    if (a > 0) s = bigMul(s, bigPow(e4, a, maxExp), maxExp);
    if (b > 0) s = bigMul(s, e6, maxExp);
    return s;
  });
}

/**
 * Coordinates of a cusp form in a triangular basis (the j-th vector starts
 * q^j with coefficient 1): read off the coefficient of q, subtract, repeat.
 */
export function coordinatesInBasis(f: BigSeries, basis: BigSeries[]): bigint[] {
  const rest = f.slice();
  const coords: bigint[] = [];
  basis.forEach((g, i) => {
    const c = rest[i + 1] ?? B0;
    coords.push(c);
    for (let m = 0; m < rest.length && m < g.length; m++) rest[m] -= c * g[m];
  });
  return coords;
}

/**
 * The matrix of T_n on S_k in the basis `cuspBasis(weight)`. Column j holds
 * the coordinates of T_n applied to the j-th basis vector, so the matrix acts
 * on column vectors of coordinates. matrix[i][j] is row i, column j.
 */
export function heckeMatrix(weight: number, n: number): bigint[][] {
  const dim = cuspBasis(weight).length;
  const basis = cuspBasisSeries(weight, n * dim);
  const short = basis.map((g) => g.slice(0, dim + 1));
  const matrix: bigint[][] = Array.from({ length: dim }, () => new Array<bigint>(dim).fill(B0));
  basis.forEach((g, j) => {
    const coords = coordinatesInBasis(heckeTn(g, n, weight), short);
    coords.forEach((c, i) => {
      matrix[i][j] = c;
    });
  });
  return matrix;
}

export function matrixMultiply(x: bigint[][], y: bigint[][]): bigint[][] {
  const n = x.length;
  return x.map((row) =>
    Array.from({ length: n }, (_, j) => row.reduce((acc, v, k) => acc + v * y[k][j], B0)),
  );
}

function matrixTrace(m: bigint[][]): bigint {
  return m.reduce((acc, row, i) => acc + row[i], B0);
}

/**
 * The characteristic polynomial det(x − M), constant term first and leading
 * coefficient 1, by the Faddeev–LeVerrier recursion (exact for whole numbers).
 */
export function characteristicPolynomial(m: bigint[][]): bigint[] {
  const n = m.length;
  const coeffs = new Array<bigint>(n + 1).fill(B0);
  coeffs[n] = B1;
  // aux starts as the identity
  let aux: bigint[][] = m.map((row, i) => row.map((_, j) => (i === j ? B1 : B0)));
  for (let k = 1; k <= n; k++) {
    const prod = matrixMultiply(m, aux);
    const c = -matrixTrace(prod) / BigInt(k);
    coeffs[n - k] = c;
    aux = prod.map((row, i) => row.map((v, j) => (i === j ? v + c : v)));
  }
  return coeffs;
}

// ---------------------------------------------------------------------------
// Numbers of the form x + y√d, for the eigenforms of a two-dimensional space
// ---------------------------------------------------------------------------

/** x + y√d with whole x and y; d is carried by the context. */
export interface Surd {
  x: bigint;
  y: bigint;
}

export function surdAdd(u: Surd, v: Surd): Surd {
  return { x: u.x + v.x, y: u.y + v.y };
}

export function surdMul(u: Surd, v: Surd, d: bigint): Surd {
  return { x: u.x * v.x + d * u.y * v.y, y: u.x * v.y + u.y * v.x };
}

export function surdScale(u: Surd, c: bigint): Surd {
  return { x: u.x * c, y: u.y * c };
}

export function surdEquals(u: Surd, v: Surd): boolean {
  return u.x === v.x && u.y === v.y;
}

export function surdToNumber(u: Surd, d: number): number {
  return Number(u.x) + Number(u.y) * Math.sqrt(d);
}

/** Write a positive whole number as s²·r with r squarefree. */
export function squarePart(n: number): { root: number; radicand: number } {
  let root = 1;
  let radicand = n;
  for (let p = 2; p * p <= radicand; p++) {
    while (radicand % (p * p) === 0) {
      radicand /= p * p;
      root *= p;
    }
  }
  return { root, radicand };
}

/** The eigen-decomposition of a Hecke operator on a two-dimensional S_k. */
export interface EigenData {
  weight: number;
  /** The operator T_n used to split the space. */
  n: number;
  matrix: bigint[][];
  trace: bigint;
  determinant: bigint;
  /** The squarefree d: eigenvalues and coefficients lie in Q(√d). */
  radicand: number;
  /** The two eigenvalues of T_n, for the signs + and −. */
  eigenvalues: [Surd, Surd];
  /**
   * The two eigenforms are g₁ + c·g₂, where g₁ = q + … and g₂ = q² + … are
   * the basis vectors: these are the two values of c.
   */
  mix: [Surd, Surd];
}

/**
 * Split a two-dimensional space S_k into eigenforms using T_n (n = 2 by
 * default). Throws if the eigenvalues are rational or are not of the form
 * x + y√d with whole x and y (they are for weight 24).
 */
export function eigenData(weight: number, n = 2): EigenData {
  const matrix = heckeMatrix(weight, n);
  if (matrix.length !== 2) throw new Error('eigenData needs a two-dimensional space of cusp forms');
  const trace = matrix[0][0] + matrix[1][1];
  const determinant = matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
  const disc = Number(trace * trace - BigInt(4) * determinant);
  if (!Number.isSafeInteger(disc) || disc <= 0) throw new Error('Discriminant out of range');
  const { root, radicand } = squarePart(disc);
  if (radicand === 1) throw new Error('The eigenvalues are rational');
  if (root % 2 !== 0 || trace % BigInt(2) !== B0) throw new Error('The eigenvalues are not of the form x + y√d');
  const half = trace / BigInt(2);
  const y = BigInt(root / 2);
  const eigenvalues: [Surd, Surd] = [
    { x: half, y },
    { x: half, y: -y },
  ];
  // First row of M·(1, c)ᵀ = λ·(1, c)ᵀ: m₁₁ + m₁₂·c = λ.
  const m12 = matrix[0][1];
  const mix = eigenvalues.map((lambda) => {
    const x = lambda.x - matrix[0][0];
    if (m12 === B0 || x % m12 !== B0 || lambda.y % m12 !== B0) throw new Error('The eigenvector is not integral');
    return { x: x / m12, y: lambda.y / m12 };
  }) as [Surd, Surd];
  return { weight, n, matrix, trace, determinant, radicand, eigenvalues, mix };
}

/** The series g₁ + c·g₂ with c = x + y√d, as coefficients in Z[√d]. */
export function surdCombination(g1: BigSeries, g2: BigSeries, c: Surd): Surd[] {
  return g1.map((v, m) => ({ x: v + c.x * g2[m], y: c.y * g2[m] }));
}

/** T_n on a series with coefficients x + y√d: it acts on x and y separately. */
export function heckeTnSurd(f: Surd[], n: number, weight: number): Surd[] {
  const xs = heckeTn(f.map((v) => v.x), n, weight);
  const ys = heckeTn(f.map((v) => v.y), n, weight);
  return xs.map((x, m) => ({ x, y: ys[m] }));
}

/** The whole-number combination g₁ + c·g₂. */
export function integerCombination(g1: BigSeries, g2: BigSeries, c: number): BigSeries {
  const cc = BigInt(Math.round(c));
  return g1.map((v, m) => v + cc * g2[m]);
}

/**
 * The ratios (T f)(m) / f(m) for m = from … from + count − 1 (null where
 * f(m) = 0). The row is constant exactly when f is an eigenform.
 */
export function ratioRow(f: BigSeries, tf: BigSeries, count: number, from = 1): Array<number | null> {
  const out: Array<number | null> = [];
  for (let m = from; m < from + count; m++) {
    out.push(f[m] === B0 || tf[m] === undefined ? null : bigRatio(tf[m], f[m]));
  }
  return out;
}

/** num / den as a double, accurate even when both are far beyond 2⁵³. */
export function bigRatio(num: bigint, den: bigint): number {
  const scale = BigInt(10) ** BigInt(12);
  return Number((num * scale) / den) / 1e12;
}

// ---------------------------------------------------------------------------
// Ramanujan's τ
// ---------------------------------------------------------------------------

/**
 * τ(1 … maxN) computed in slices, so that a page can stay responsive.
 * ∏ (1 − qⁿ)²⁴ is the eighth power of Jacobi's sparse series
 * ∏ (1 − qⁿ)³ = Σ (−1)^k (2k + 1) q^(k(k+1)/2), so it takes seven
 * multiplications by a series with about √(2·maxN) terms.
 */
export interface TauJob {
  readonly maxN: number;
  /** Work for about budgetMs; returns true when finished. */
  step(budgetMs: number): boolean;
  /** Fraction of the work done, 0 … 1. */
  progress(): number;
  /** τ(0 … maxN) with τ(0) = 0; only valid once step has returned true. */
  result(): bigint[];
}

const PASSES = 7;

export function createTauJob(maxN: number): TauJob {
  const len = Math.max(1, maxN); // exponents 0 … maxN − 1 of the product
  const terms: Array<[number, bigint]> = [];
  for (let k = 0; (k * (k + 1)) / 2 < len; k++) {
    terms.push([(k * (k + 1)) / 2, BigInt((k % 2 === 0 ? 1 : -1) * (2 * k + 1))]);
  }
  let current = new Array<bigint>(len).fill(B0);
  for (const [e, c] of terms) current[e] = c;
  let next = new Array<bigint>(len).fill(B0);
  let pass = 0;
  let row = 0;
  let done = maxN < 1;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  return {
    maxN,
    step(budgetMs: number) {
      if (done) return true;
      const start = now();
      for (;;) {
        const stop = Math.min(len, row + 48);
        for (; row < stop; row++) {
          let acc = B0;
          for (const [e, c] of terms) {
            if (e > row) break;
            const v = current[row - e];
            if (v !== B0) acc += c * v;
          }
          next[row] = acc;
        }
        if (row >= len) {
          const spare = current;
          current = next;
          next = spare;
          row = 0;
          pass++;
          if (pass >= PASSES) {
            done = true;
            return true;
          }
        }
        if (now() - start >= budgetMs) return false;
      }
    },
    progress() {
      return done ? 1 : (pass + row / len) / PASSES;
    },
    result() {
      const out = new Array<bigint>(maxN + 1).fill(B0);
      for (let n = 1; n <= maxN; n++) out[n] = current[n - 1];
      return out;
    },
  };
}

/** τ(0 … maxN) in one go, by running a TauJob to the end. */
export function tauTable(maxN: number): bigint[] {
  const job = createTauJob(maxN);
  while (!job.step(1000)) {
    /* keep going */
  }
  return job.result();
}

/** The terms d¹¹ τ(mn/d²) for d | gcd(m, n). Their sum is τ(m)τ(n). */
export interface ProductTerm {
  d: number;
  /** mn / d² */
  index: number;
  /** d¹¹ τ(mn/d²) */
  value: bigint;
}

export function heckeProductTerms(m: number, n: number, tau: readonly bigint[]): ProductTerm[] {
  const g = gcd(m, n);
  const out: ProductTerm[] = [];
  for (let d = 1; d <= g; d++) {
    if (g % d !== 0) continue;
    const index = (m / d) * (n / d);
    out.push({ d, index, value: BigInt(d) ** BigInt(11) * tau[index] });
  }
  return out;
}

/** One prime power in the reconstruction of τ(n). */
interface PrimePowerChain {
  p: number;
  r: number;
  /** τ(p⁰), τ(p¹), …, τ(p^r) from the recursion τ(p^(j+1)) = τ(p)τ(p^j) − p¹¹τ(p^(j−1)). */
  values: bigint[];
}

export interface TauReconstruction {
  n: number;
  chains: PrimePowerChain[];
  /** The product of the τ(p^r). */
  value: bigint;
}

/** Build τ(n) from the values τ(p) at primes alone. */
export function tauFromPrimes(n: number, tauAtPrime: (p: number) => bigint): TauReconstruction {
  const chains: PrimePowerChain[] = [];
  let value = B1;
  for (const [p, r] of factorize(n)) {
    const tp = tauAtPrime(p);
    const p11 = BigInt(p) ** BigInt(11);
    const values = [B1, tp];
    for (let j = 1; j < r; j++) values.push(tp * values[j] - p11 * values[j - 1]);
    values.length = r + 1;
    chains.push({ p, r, values });
    value *= values[r];
  }
  return { n, chains, value };
}

/** τ(p) / (2 p^(11/2)): Deligne's theorem puts it in [−1, 1]. */
export function normalisedTau(tau: bigint, p: number): number {
  return Number(tau) / (2 * Math.pow(p, 5.5));
}

/** x mod m in 0 … m − 1, for a possibly negative BigInt. */
export function bigMod(x: bigint, m: number): number {
  const mm = BigInt(m);
  return Number(((x % mm) + mm) % mm);
}

/** One row of Ramanujan's congruence τ(n) ≡ σ₁₁(n) (mod 691). */
export interface CongruenceRow {
  n: number;
  tau: bigint;
  sigma11: bigint;
  tauMod: number;
  sigmaMod: number;
  /** (σ₁₁(n) − τ(n)) / 691 when the difference is divisible, else null. */
  quotient: bigint | null;
}

export function congruenceRow(n: number, tau: bigint, sigma11: bigint): CongruenceRow {
  const diff = sigma11 - tau;
  const m = BigInt(691);
  return {
    n,
    tau,
    sigma11,
    tauMod: bigMod(tau, 691),
    sigmaMod: bigMod(sigma11, 691),
    quotient: diff % m === B0 ? diff / m : null,
  };
}

/** σ₁₁(n) for a single n. */
export function sigma11(n: number): bigint {
  let total = B0;
  for (let d = 1; d * d <= n; d++) {
    if (n % d !== 0) continue;
    total += BigInt(d) ** BigInt(11);
    if (d * d !== n) total += BigInt(n / d) ** BigInt(11);
  }
  return total;
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

/** A whole number with thousands separators and a true minus sign. */
export function formatBig(x: bigint): string {
  const negative = x < B0;
  const digits = (negative ? -x : x).toString();
  return (negative ? '−' : '') + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** "540 + 12√144169", "−4,712", "√5". */
export function formatSurd(u: Surd, d: number): string {
  if (u.y === B0) return formatBig(u.x);
  const size = u.y < B0 ? -u.y : u.y;
  const root = `${size === B1 ? '' : formatBig(size)}√${d}`;
  if (u.x === B0) return (u.y < B0 ? '−' : '') + root;
  return `${formatBig(u.x)} ${u.y < B0 ? '−' : '+'} ${root}`;
}

/** "x² − 1080x − 20468736" from coefficients, constant term first. */
export function formatPolynomial(coeffs: readonly bigint[]): string {
  let out = '';
  for (let e = coeffs.length - 1; e >= 0; e--) {
    const c = coeffs[e];
    if (c === B0) continue;
    const size = c < B0 ? -c : c;
    const sign = c < B0 ? '−' : '+';
    const variable = e === 0 ? '' : e === 1 ? 'x' : `x${superscriptDigits(e)}`;
    const body = (size === B1 && e > 0 ? '' : size.toString()) + variable;
    out += out === '' ? (c < B0 ? '−' : '') + body : ` ${sign} ${body}`;
  }
  return out || '0';
}
