/**
 * Termination of the linear loop
 *     while (c·x > 0) x = A·x
 * for an integer matrix A and integer vector c.
 *
 * From a given start x the loop runs forever exactly when u(n) = c·Aⁿx > 0 for every n, a strict
 * positivity question about a linear recurrence of order at most the dimension. For 2×2 matrices it
 * is always decidable (order 2); `decideStart` uses the positivity checker of lib/skolem/positivity.ts.
 *
 * “Does it terminate on every real input?” is Tiwari’s question (CAV 2004). For this homogeneous loop
 * it has a clean exact answer. Let μ_c be the minimal polynomial of the row sequence c, cA, cA², …
 * (the smallest monic μ with c·μ(A) = 0); its roots are exactly the eigenvalues that some input can
 * make appear in u. Then the loop terminates on every real input iff μ_c has no positive real root:
 *  - if λ > 0 is a root, there is a real x in the generalised eigenspace of λ with c·Aⁿx > 0 for all
 *    n (an eigenvector v with c·v > 0, or, when c vanishes on the eigenvectors, Aᵐw for a suitable
 *    generalised eigenvector w and large m);
 *  - if not, every nonzero u has no positive real dominant root, so it is negative infinitely often
 *    (Bell and Gerhold, 2007), and u ≡ 0 means c·x = 0, when the loop stops at once.
 * Positive real roots are counted exactly with a Sturm sequence in BigInt.
 *
 * Over the rationals or integers (Braverman, CAV 2006) the answer can differ, because the real
 * witness may point in an irrational direction. For 2×2 matrices `terminatesOnRationals2` decides it
 * exactly.
 */
import { ONE, ZERO } from './bigint';
import { findRecurrence } from './closed-form';
import { C, type Complex } from './complex';
import { type Poly, degree, derivative, divideExact, mul, polyGcd, primitive, pseudoDivide, squarefreePart, trim } from './poly';
import { analysePositivity, type PositivityReport } from './positivity';
import { charPoly, type Matrix, matVec } from './recurrence';
import { complexNullSpace, orbitRecurrence } from './matrix';
import { polyRoots } from './roots';

const dot = (a: readonly bigint[], b: readonly bigint[]) => a.reduce((s, x, i) => s + x * b[i], ZERO);
const rowTimes = (r: readonly bigint[], A: Matrix): bigint[] => A[0].map((_, j) => r.reduce((s, x, i) => s + x * A[i][j], ZERO));

/* ------------------------------------------------------------------ */
/* Running the loop                                                    */
/* ------------------------------------------------------------------ */

export interface LoopRun {
  /** x₀, x₁, … for as long as the loop ran (including the state at which it stopped). */
  states: bigint[][];
  /** The values c·xₙ. */
  guards: bigint[];
  /** The number of iterations before the guard failed, or null if it was still running at the cap. */
  exitStep: number | null;
}

/** Run the loop exactly for at most `maxSteps` iterations (stopping early if entries pass `maxDigits`). */
export function runLoop(A: Matrix, c: readonly bigint[], x: readonly bigint[], maxSteps: number, maxDigits = 400): LoopRun {
  const states: bigint[][] = [];
  const guards: bigint[] = [];
  let cur = x.slice();
  for (let n = 0; n <= maxSteps; n++) {
    states.push(cur);
    const g = dot(c, cur);
    guards.push(g);
    if (g <= ZERO) return { states, guards, exitStep: n };
    if (cur.some((v) => v.toString().length > maxDigits + 1)) break;
    cur = matVec(A, cur);
  }
  return { states, guards, exitStep: null };
}

/**
 * Iterations until exit for a real start, in floating point, capped. The loop is homogeneous, so the
 * state is rescaled each step (the signs of c·xₙ do not change), which keeps every number finite.
 */
export function escapeSteps(A: readonly (readonly number[])[], c: readonly number[], x: readonly number[], cap: number): number | null {
  let v = x.slice();
  const k = v.length;
  for (let n = 0; n <= cap; n++) {
    let g = 0;
    for (let i = 0; i < k; i++) g += c[i] * v[i];
    if (!(g > 0)) return n;
    const w = new Array<number>(k).fill(0);
    let m = 0;
    for (let i = 0; i < k; i++) {
      let s = 0;
      for (let j = 0; j < k; j++) s += A[i][j] * v[j];
      w[i] = s;
      m = Math.max(m, Math.abs(s));
    }
    if (m === 0) return n + 1;
    for (let i = 0; i < k; i++) w[i] /= m;
    v = w;
  }
  return null;
}

export interface StartVerdict {
  /** 'terminates' with the exact step, 'runs-forever' (proved), or 'undecided'. */
  status: 'terminates' | 'runs-forever' | 'undecided';
  step: number | null;
  positivity: PositivityReport;
}

/** Decide termination from one start: the loop runs forever iff c·Aⁿx > 0 for all n. */
export function decideStart(A: Matrix, c: readonly bigint[], x: readonly bigint[]): StartVerdict {
  const positivity = analysePositivity(orbitRecurrence(A, x, c), { strict: true, search: 400 });
  if (positivity.firstNegative !== null) return { status: 'terminates', step: positivity.firstNegative, positivity };
  if (positivity.status === 'positive') return { status: 'runs-forever', step: null, positivity };
  if (positivity.status === 'not-positive') return { status: 'terminates', step: null, positivity };
  return { status: 'undecided', step: null, positivity };
}

/* ------------------------------------------------------------------ */
/* Exact algebra: μ_c and Sturm sequences                              */
/* ------------------------------------------------------------------ */

function lcm(p: Poly, q: Poly): Poly {
  const g = polyGcd(p, q);
  return primitive(divideExact(mul(p, q), g));
}

/**
 * μ_c, the minimal polynomial of the row sequence c, cA, cA², …: the lcm of the minimal polynomials
 * of its coordinate sequences, each found exactly by Berlekamp–Massey from 2k terms. Constant term
 * first, monic. [1] when c = 0.
 */
export function rowMinimalPolynomial(A: Matrix, c: readonly bigint[]): Poly {
  const k = A.length;
  const rows: bigint[][] = [];
  let r = c.slice();
  for (let n = 0; n < 2 * k + 2; n++) {
    rows.push(r);
    r = rowTimes(r, A);
  }
  let mu: Poly = [ONE];
  for (let i = 0; i < k; i++) {
    const seq = rows.map((row) => row[i]);
    if (seq.every((v) => v === ZERO)) continue;
    const found = findRecurrence(seq);
    if (!found.coeffs) continue;
    mu = lcm(mu, charPoly(found.coeffs));
  }
  // Make it monic with a positive leading coefficient (it is monic up to sign).
  return mu[mu.length - 1] < ZERO ? mu.map((v) => -v) : mu;
}

const signOf = (x: bigint) => (x > ZERO ? 1 : x < ZERO ? -1 : 0);

/**
 * The number of distinct positive real roots of an integer polynomial, exactly, by a Sturm sequence.
 * Remainders come from pseudo-division, with the sign corrected for the multiplier lc^e and the
 * content divided out, so every step stays in ℤ[x].
 */
export function positiveRealRootCount(p: Poly): number {
  let f = trim(p);
  // Remove the root 0 and repeated roots.
  let i = 0;
  while (i < f.length && f[i] === ZERO) i++;
  f = f.slice(i);
  if (degree(f) < 1) return 0;
  f = squarefreePart(f);
  if (degree(f) < 1) return 0;
  const seq: Poly[] = [f, primitive(derivative(f))];
  // primitive() makes the leading coefficient positive; Sturm needs the true derivative’s sign.
  if (derivative(f)[degree(f) - 1] * seq[1][seq[1].length - 1] < ZERO) seq[1] = seq[1].map((v) => -v);
  while (degree(seq[seq.length - 1]) > 0) {
    const a = seq[seq.length - 2];
    const b = seq[seq.length - 1];
    const { r } = pseudoDivide(a, b);
    if (!r.length) break;
    const e = degree(a) - degree(b) + 1;
    const lb = b[b.length - 1];
    // pseudoDivide returns r with lc(b)^e·a = q·b + r; its sign must be undone when lc(b)^e < 0.
    const flip = lb < ZERO && e % 2 === 1 ? -1 : 1;
    let g = ZERO;
    for (const v of r) g = g === ZERO ? (v < ZERO ? -v : v) : gcdBig(g, v);
    const next = r.map((v) => (BigInt(-flip) * v) / (g === ZERO ? ONE : g));
    seq.push(trim(next));
  }
  const variations = (signs: number[]) => {
    const s = signs.filter((x) => x !== 0);
    let v = 0;
    for (let j = 1; j < s.length; j++) if (s[j] !== s[j - 1]) v++;
    return v;
  };
  const at0 = seq.map((q) => signOf(q[0] ?? ZERO));
  const atInf = seq.map((q) => signOf(q[q.length - 1]));
  return variations(at0) - variations(atInf);
}

function gcdBig(a: bigint, b: bigint): bigint {
  a = a < ZERO ? -a : a;
  b = b < ZERO ? -b : b;
  while (b !== ZERO) [a, b] = [b, a % b];
  return a;
}

/* ------------------------------------------------------------------ */
/* Tiwari: every real input                                            */
/* ------------------------------------------------------------------ */

export interface RealTermination {
  /** True when the loop stops on every real input. */
  terminatesOnAllReals: boolean;
  /** μ_c, constant term first. */
  mu: Poly;
  /** Number of distinct positive real roots of μ_c (exact). */
  positiveRoots: number;
  /** The largest positive real root, numerically. */
  lambda: number | null;
  /** A real start that runs forever (numerical), when one exists. */
  witness: number[] | null;
  /** True when c vanishes on the eigenvectors of λ, so the witness had to come from a Jordan chain. */
  jordan: boolean;
}

/** Right eigenvectors (real parts) of A for a real eigenvalue λ, numerically. */
function realEigenvectors(A: Matrix, lambda: number, power = 1): number[][] {
  const k = A.length;
  let B: Complex[][] = A.map((row, i) => row.map((v, j) => C(Number(v) - (i === j ? lambda : 0))));
  const base = B;
  for (let p = 1; p < power; p++) {
    B = B.map((row) => base[0].map((_, j) => row.reduce((s, z, t) => C(s.re + z.re * base[t][j].re, 0), C(0))));
  }
  return complexNullSpace(B, 1e-7).map((v) => v.slice(0, k).map((z) => z.re));
}

const fdot = (a: readonly number[], b: readonly number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

/** Tiwari’s question for this loop, answered exactly (the witness is numerical). */
export function realTermination(A: Matrix, c: readonly bigint[]): RealTermination {
  const mu = rowMinimalPolynomial(A, c);
  const positiveRoots = positiveRealRootCount(mu);
  if (positiveRoots === 0) return { terminatesOnAllReals: true, mu, positiveRoots, lambda: null, witness: null, jordan: false };
  const roots = polyRoots(mu).filter((r) => r.z.im === 0 && r.z.re > 0);
  const lambda = roots.length ? Math.max(...roots.map((r) => r.z.re)) : null;
  let witness: number[] | null = null;
  let jordan = false;
  if (lambda !== null) {
    const cf = c.map(Number);
    const vs = realEigenvectors(A, lambda);
    const v = vs.find((w) => Math.abs(fdot(cf, w)) > 1e-7 * Math.max(1, ...w.map(Math.abs)));
    if (v) {
      witness = fdot(cf, v) > 0 ? v : v.map((t) => -t);
    } else {
      // c vanishes on the eigenvectors: use a generalised eigenvector and run it forward.
      jordan = true;
      const k = A.length;
      const Af = A.map((row) => row.map(Number));
      for (const w0 of realEigenvectors(A, lambda, k)) {
        for (const sgn of [1, -1]) {
          let w = w0.map((t) => t * sgn);
          for (let m = 0; m < 200 && !witness; m++) {
            if (escapeSteps(Af, cf, w, 400) === null) witness = w;
            w = Af.map((row) => fdot(row, w));
            const s = Math.max(...w.map(Math.abs)) || 1;
            w = w.map((t) => t / s);
          }
        }
        if (witness) break;
      }
    }
    if (witness) {
      const s = Math.max(...witness.map(Math.abs)) || 1;
      witness = witness.map((t) => t / s);
    }
  }
  return { terminatesOnAllReals: false, mu, positiveRoots, lambda, witness, jordan };
}

/* ------------------------------------------------------------------ */
/* Braverman: every rational (or integer) input, 2×2                   */
/* ------------------------------------------------------------------ */

export interface RationalTermination2 {
  terminatesOnAllRationals: boolean;
  /** Why, in a sentence. */
  reason: string;
  /** A small integer start that runs forever, proved by `decideStart`, when one was found. */
  witness: bigint[] | null;
}

/**
 * For a 2×2 integer matrix. Over ℚ (equivalently ℤ, by scaling: the loop is homogeneous) the answer
 * agrees with the real one except in one case: μ_c is an irreducible quadratic whose positive root λ
 * is smaller in modulus than its negative conjugate λ′. Then the real witness points along the
 * irrational eigenvector of λ; a rational start has nonzero, conjugate coefficients on both roots,
 * so the λ′ⁿ term eventually dominates and alternates in sign, and the loop stops. In every other
 * case with a positive root there is a rational start that runs forever: a rational eigenvector
 * when λ is an integer, a rational start near the eigenvector of a dominant λ, or, when λ′ = −λ, a
 * start with c·x > 0 and c·Ax > 0 (then u(n + 2) = λ²u(n) keeps every term positive).
 */
export function terminatesOnRationals2(A: Matrix, c: readonly bigint[], searchRadius = 12): RationalTermination2 {
  if (A.length !== 2) throw new Error('terminatesOnRationals2 is for 2×2 matrices');
  const real = realTermination(A, c);
  const findWitness = (): bigint[] | null => {
    for (let r = 1; r <= searchRadius; r++) {
      for (let a = -r; a <= r; a++) {
        for (const b of [-r, r]) {
          for (const x of [[BigInt(a), BigInt(b)], [BigInt(b), BigInt(a)]]) {
            if (decideStart(A, c, x).status === 'runs-forever') return x;
          }
        }
      }
    }
    return null;
  };
  if (real.terminatesOnAllReals) {
    return { terminatesOnAllRationals: true, reason: 'it terminates on every real input, so on every rational one', witness: null };
  }
  const mu = real.mu;
  if (degree(mu) === 2) {
    const disc = mu[1] * mu[1] - BigInt(4) * mu[0] * mu[2];
    const isSquare = disc >= ZERO && isqrt(disc) * isqrt(disc) === disc;
    if (!isSquare) {
      // λ, λ′ = (−b ± √disc)/2 with mu = x² + b x + c₀: the positive root is the smaller in modulus iff the trace −b < 0.
      const trace = -mu[1];
      if (trace < ZERO) {
        return {
          terminatesOnAllRationals: true,
          reason: 'the positive eigenvalue is irrational and smaller in modulus than its negative conjugate, so every rational start eventually alternates in sign',
          witness: null,
        };
      }
    }
  }
  const witness = findWitness();
  return {
    terminatesOnAllRationals: false,
    reason:
      degree(mu) === 2 && mu[1] === ZERO
        ? 'the eigenvalues are ±√d, so u(n + 2) = d·u(n), and a start with c·x > 0 and c·Ax > 0 runs forever'
        : 'a positive eigenvalue is rational or dominant, so starts near its eigenvector run forever',
    witness,
  };
}

function isqrt(n: bigint): bigint {
  if (n < BigInt(2)) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n))));
  while (x * x > n) x -= ONE;
  while ((x + ONE) * (x + ONE) <= n) x += ONE;
  return x;
}

/* ------------------------------------------------------------------ */
/* Real eigenvectors of a 2×2 matrix, for drawing                      */
/* ------------------------------------------------------------------ */

export interface EigenDirection {
  lambda: number;
  /** A unit eigenvector. */
  dir: [number, number];
}

/** The real eigenvalues of a 2×2 matrix with unit eigenvectors (numerical; empty for complex eigenvalues). */
export function realEigenDirections2(A: readonly (readonly number[])[]): EigenDirection[] {
  const [[a, b], [c, d]] = A;
  const tr = a + d;
  const det = a * d - b * c;
  const disc = tr * tr - 4 * det;
  if (disc < 0) return [];
  const root = Math.sqrt(disc);
  const lambdas = disc === 0 ? [tr / 2] : [(tr + root) / 2, (tr - root) / 2];
  const out: EigenDirection[] = [];
  for (const l of lambdas) {
    // (A − λI)v = 0: use whichever row is not zero.
    let v: [number, number];
    if (Math.abs(b) > 1e-12 || Math.abs(a - l) > 1e-12) v = [b, l - a];
    else if (Math.abs(c) > 1e-12 || Math.abs(d - l) > 1e-12) v = [l - d, c];
    else v = [1, 0];
    const n = Math.hypot(v[0], v[1]);
    if (n === 0) continue;
    out.push({ lambda: l, dir: [v[0] / n, v[1] / n] });
    if (Math.abs(b) <= 1e-12 && Math.abs(c) <= 1e-12 && Math.abs(a - d) <= 1e-12) out.push({ lambda: l, dir: [0, 1] });
  }
  return out;
}
