/**
 * Simultaneous approximation, lattice reduction and S-unit equations: the setting of Schmidt’s
 * subspace theorem (1972).
 *
 * Dirichlet: for real α₁, …, αₙ there are infinitely many q with every ‖qαᵢ‖ < q^(−1/n). Schmidt:
 * for algebraic numbers with 1, α₁, …, αₙ linearly independent over ℚ, the exponent 1/n + ε is
 * achieved only finitely often. LLL (Lenstra, Lenstra and Lovász, 1982) finds such q quickly, by
 * finding a short vector in a lattice built from the αᵢ; the same reduction is what turns Baker’s
 * bounds into complete solutions.
 */
import { distanceToInteger, type Interval } from './real';

const B = BigInt;
const ZERO = B(0);
const ONE = B(1);

/** Exact rational numbers with BigInt numerator and positive denominator. */
interface Q {
  n: bigint;
  d: bigint;
}

function gcd(a: bigint, b: bigint): bigint {
  a = a < ZERO ? -a : a;
  b = b < ZERO ? -b : b;
  while (b !== ZERO) [a, b] = [b, a % b];
  return a;
}
function q(n: bigint, d: bigint = ONE): Q {
  if (d < ZERO) [n, d] = [-n, -d];
  const g = gcd(n, d) || ONE;
  return { n: n / g, d: d / g };
}
const add = (x: Q, y: Q) => q(x.n * y.d + y.n * x.d, x.d * y.d);
const sub = (x: Q, y: Q) => q(x.n * y.d - y.n * x.d, x.d * y.d);
const mul = (x: Q, y: Q) => q(x.n * y.n, x.d * y.d);
const div = (x: Q, y: Q) => q(x.n * y.d, x.d * y.n);
const lt = (x: Q, y: Q) => x.n * y.d < y.n * x.d;
/** Nearest integer to a rational (halves round up), by floor division. */
function round(x: Q): bigint {
  const num = x.n * B(2) + x.d;
  const den = x.d * B(2);
  const r = num / den;
  return num % den !== ZERO && num < ZERO ? r - ONE : r;
}

function dot(u: readonly bigint[], v: readonly bigint[]): bigint {
  let s = ZERO;
  for (let i = 0; i < u.length; i++) s += u[i] * v[i];
  return s;
}

export interface LllStep {
  kind: 'size' | 'swap';
  /** Which basis vector changed (index k), and with what. */
  k: number;
  j?: number;
  factor?: bigint;
}

/**
 * The LLL algorithm with δ = 3/4, in exact rational arithmetic (fine for the small dimensions used
 * here). Returns the reduced basis and the list of size reductions and swaps it made.
 */
export function lll(basis: readonly (readonly bigint[])[], maxSteps = 5000): { basis: bigint[][]; steps: LllStep[] } {
  const b = basis.map((v) => v.slice());
  const n = b.length;
  const steps: LllStep[] = [];
  const delta = q(B(3), B(4));
  // Gram–Schmidt data, recomputed in full when needed (n ≤ 5).
  const gs = () => {
    const bstar: Q[][] = [];
    const mu: Q[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => q(ZERO)));
    const norms: Q[] = [];
    for (let i = 0; i < n; i++) {
      let v = b[i].map((x) => q(x));
      for (let j = 0; j < i; j++) {
        const num = v.length ? b[i].reduce((s, x, t) => add(s, mul(q(x), bstar[j][t])), q(ZERO)) : q(ZERO);
        mu[i][j] = norms[j].n === ZERO ? q(ZERO) : div(num, norms[j]);
        v = v.map((x, t) => sub(x, mul(mu[i][j], bstar[j][t])));
      }
      bstar.push(v);
      norms.push(v.reduce((s, x) => add(s, mul(x, x)), q(ZERO)));
    }
    return { mu, norms };
  };
  let k = 1;
  let { mu, norms } = gs();
  while (k < n && steps.length < maxSteps) {
    for (let j = k - 1; j >= 0; j--) {
      const r = round(mu[k][j]);
      if (r !== ZERO) {
        b[k] = b[k].map((x, t) => x - r * b[j][t]);
        steps.push({ kind: 'size', k, j, factor: r });
        ({ mu, norms } = gs());
      }
    }
    const lhs = norms[k];
    const rhs = mul(sub(delta, mul(mu[k][k - 1], mu[k][k - 1])), norms[k - 1]);
    if (lt(lhs, rhs)) {
      [b[k], b[k - 1]] = [b[k - 1], b[k]];
      steps.push({ kind: 'swap', k });
      ({ mu, norms } = gs());
      k = Math.max(k - 1, 1);
    } else k++;
  }
  return { basis: b, steps };
}

/** Squared Euclidean length. */
export function norm2(v: readonly bigint[]): bigint {
  return dot(v, v);
}

export interface SimultaneousResult {
  q: bigint;
  /** ‖qαᵢ‖ for each i. */
  dists: number[];
  /** q^(1/n)·max‖qαᵢ‖: Dirichlet guarantees infinitely many q with this below 1. */
  dirichletRatio: number;
}

function simultaneousFor(alphas: readonly Interval[], qv: bigint): SimultaneousResult {
  const dists = alphas.map((a) => distanceToInteger(a, qv).dist);
  const qn = Number(qv);
  return { q: qv, dists, dirichletRatio: qn ** (1 / alphas.length) * Math.max(...dists) };
}

/**
 * A lattice for simultaneous approximation of α₁, …, αₙ with weight C = 10^k:
 * rows (1, ⌊C·α₁⌉, …, ⌊C·αₙ⌉), (0, C, 0, …), …, (0, …, 0, C). A short vector
 * (q, q·Cα₁ − p₁C, …) has q small and every qαᵢ close to an integer pᵢ.
 */
export function approximationLattice(alphas: readonly Interval[], log10C: number): bigint[][] {
  const k = Math.max(1, Math.min(60, Math.floor(Number.isFinite(log10C) ? log10C : 6)));
  const C = B(10) ** B(k);
  const n = alphas.length;
  const first = [ONE, ...alphas.map((a) => ((a.lo + a.hi) * C + a.scale) / (B(2) * a.scale))];
  const rows = [first];
  for (let i = 0; i < n; i++) rows.push(Array.from({ length: n + 1 }, (_, t) => (t === i + 1 ? C : ZERO)));
  return rows;
}

/** LLL on the approximation lattice; the denominators q read off the reduced basis, best first. */
export function lllApproximations(alphas: readonly Interval[], log10C: number) {
  const lattice = approximationLattice(alphas, log10C);
  const { basis, steps } = lll(lattice);
  const results = basis
    .map((v) => (v[0] < ZERO ? -v[0] : v[0]))
    .filter((qv) => qv > ZERO)
    .map((qv) => simultaneousFor(alphas, qv))
    .sort((x, y) => x.dirichletRatio - y.dirichletRatio);
  return { lattice, basis, steps, results };
}

/** The best q ≤ Q (by max‖qαᵢ‖ records), by trying every q (Q capped at 200 000). */
export function simultaneousRecords(alphas: readonly Interval[], Q: number): SimultaneousResult[] {
  const n = Math.max(1, Math.min(200_000, Math.floor(Number.isFinite(Q) ? Q : 1)));
  const out: SimultaneousResult[] = [];
  let best = Infinity;
  for (let i = 1; i <= n; i++) {
    const r = simultaneousFor(alphas, B(i));
    const m = Math.max(...r.dists);
    if (m < best) {
      best = m;
      out.push(r);
    }
  }
  return out;
}

/** The S-smooth numbers up to N for a set of primes S (N capped at 10^12). */
export function smoothNumbers(primes: readonly number[], N: number): number[] {
  const n = Math.max(1, Math.min(1e12, Math.floor(Number.isFinite(N) ? N : 1)));
  let list = [1];
  for (const p of primes) {
    const next: number[] = [];
    for (const v of list) for (let x = v; x <= n; x *= p) next.push(x);
    list = next;
  }
  return list.sort((a, b) => a - b);
}

function gcdNum(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * Every solution of a + b = c in S-smooth, pairwise coprime positive integers with a ≤ b and
 * c ≤ N. The S-unit theorem (Siegel, Mahler; made quantitative by the subspace theorem) says
 * there are finitely many, whatever N.
 */
export function sUnitSolutions(primes: readonly number[], N: number): [number, number, number][] {
  const smooth = smoothNumbers(primes, N);
  const set = new Set(smooth);
  const out: [number, number, number][] = [];
  for (let i = 0; i < smooth.length; i++) {
    const a = smooth[i];
    for (let j = i; j < smooth.length; j++) {
      const b = smooth[j];
      const c = a + b;
      if (c > N) break;
      if (set.has(c) && gcdNum(a, b) === 1) out.push([a, b, c]);
    }
  }
  return out;
}

/**
 * Replays the steps `lll` reports on the starting basis, returning the basis after each step
 * (the first entry is the starting basis, the last the reduced one), for stepping through.
 */
export function lllSnapshots(basis: readonly (readonly bigint[])[], steps: readonly LllStep[]): bigint[][][] {
  let b = basis.map((v) => v.slice());
  const out = [b.map((v) => v.slice())];
  for (const s of steps) {
    b = b.map((v) => v.slice());
    if (s.kind === 'size') {
      const r = s.factor ?? ZERO;
      const j = s.j ?? 0;
      b[s.k] = b[s.k].map((x, t) => x - r * b[j][t]);
    } else {
      [b[s.k], b[s.k - 1]] = [b[s.k - 1], b[s.k]];
    }
    out.push(b.map((v) => v.slice()));
  }
  return out;
}

/** The denominator q a lattice vector encodes (its first coordinate, made positive), and how good it is. */
export function vectorApproximation(alphas: readonly Interval[], v: readonly bigint[]): SimultaneousResult | null {
  const qv = v[0] < ZERO ? -v[0] : v[0];
  return qv > ZERO ? simultaneousFor(alphas, qv) : null;
}

export interface DecimalStep {
  k: number;
  /** log₁₀ ‖bᵏα‖: how close bᵏα is to a whole number. */
  log10Dist: number;
  /** The exponent the fraction p/bᵏ achieves: −log|α − p/bᵏ| / log bᵏ = 1 + (−log ‖bᵏα‖)/(k log b). */
  exponent: number;
}

/**
 * Ridout’s setting: approximations p/bᵏ whose denominators are powers of a fixed base, for k = 1..K
 * (K capped at 300). Ridout (1957) proved that for algebraic α, exponent 1 + ε is beaten only finitely
 * often. α must be known to more than K·log₁₀ b + 20 digits.
 */
export function decimalExponents(alpha: Interval, base: number, K: number): DecimalStep[] {
  const b = Math.max(2, Math.min(16, Math.floor(Number.isFinite(base) ? base : 10)));
  const n = Math.max(1, Math.min(300, Math.floor(Number.isFinite(K) ? K : 1)));
  const scaleDigits = alpha.scale.toString().length - 1;
  const lb = Math.log10(b);
  const out: DecimalStep[] = [];
  let pow = ONE;
  for (let k = 1; k <= n; k++) {
    pow *= B(b);
    if (k * lb + 20 > scaleDigits) break;
    const { dist } = distanceToInteger(alpha, pow);
    const log10Dist = dist > 0 ? Math.log10(dist) : -(scaleDigits - k * lb);
    out.push({ k, log10Dist, exponent: 1 + -log10Dist / (k * lb) });
  }
  return out;
}

/** The S-unit solutions with c above `limit`, to show that the list stops. */
export function largestSUnit(solutions: readonly [number, number, number][]): [number, number, number] | null {
  return solutions.reduce<[number, number, number] | null>((m, s) => (!m || s[2] > m[2] ? s : m), null);
}
