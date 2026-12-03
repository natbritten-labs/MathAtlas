/**
 * Small quantum computations, simulated classically.
 *
 * Three parts:
 *  - a state-vector simulator with real amplitudes, enough for Grover's search
 *    on up to about 12 qubits (the oracle reflection and the reflection about
 *    the mean), with the closed forms the simulation is checked against;
 *  - the quantum Fourier transform of a periodic state (a radix-2 FFT over
 *    complex amplitudes) and the classical parts of Shor's algorithm: orders,
 *    continued fractions and factor extraction;
 *  - models of how running times scale, as base-10 logarithms of operation
 *    counts, for the calculator.
 *
 * Simulating q qubits takes 2^q amplitudes. That exponential cost is why
 * these are small, and it is the reason anyone wants the real machine.
 */
import { mulberry32, type Clause, type Formula } from '@/lib/complexity/cnf';

// ---------------------------------------------------------------------------
// Grover's search
// ---------------------------------------------------------------------------

/** The uniform superposition over N = 2^qubits items: every amplitude 1/√N. */
export function uniformState(qubits: number): Float64Array {
  const size = 2 ** qubits;
  return new Float64Array(size).fill(1 / Math.sqrt(size));
}

/** The oracle: flip the sign of every marked amplitude. */
export function applyOracle(state: Float64Array, marked: Uint8Array): Float64Array {
  const out = new Float64Array(state.length);
  for (let i = 0; i < state.length; i++) out[i] = marked[i] ? -state[i] : state[i];
  return out;
}

export function meanAmplitude(state: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < state.length; i++) sum += state[i];
  return sum / state.length;
}

/** The diffusion step: reflect every amplitude about the mean. */
export function reflectAboutMean(state: Float64Array): Float64Array {
  const mean = meanAmplitude(state);
  const out = new Float64Array(state.length);
  for (let i = 0; i < state.length; i++) out[i] = 2 * mean - state[i];
  return out;
}

/** The total probability of a real state: the sum of squared amplitudes. */
export function norm(state: Float64Array): number {
  let sum = 0;
  for (let i = 0; i < state.length; i++) sum += state[i] * state[i];
  return sum;
}

/** The chance that measuring the state gives a marked item. */
export function markedProbability(state: Float64Array, marked: Uint8Array): number {
  let sum = 0;
  for (let i = 0; i < state.length; i++) if (marked[i]) sum += state[i] * state[i];
  return sum;
}

/**
 * The state after `halfSteps` reflections, starting from uniform. Even counts
 * are whole Grover iterations; an odd count stops after the oracle.
 */
export function groverState(qubits: number, marked: Uint8Array, halfSteps: number): Float64Array {
  let state = uniformState(qubits);
  for (let h = 0; h < halfSteps; h++) state = h % 2 === 0 ? applyOracle(state, marked) : reflectAboutMean(state);
  return state;
}

/** A marking with one marked item. */
export function singleMark(size: number, index: number): Uint8Array {
  const marked = new Uint8Array(size);
  marked[index] = 1;
  return marked;
}

/** The Grover angle θ with sin θ = √(M/N). Each iteration rotates the state by 2θ. */
export function groverAngle(size: number, markedCount: number): number {
  return Math.asin(Math.sqrt(markedCount / size));
}

/** Closed form: the success probability after k iterations is sin²((2k + 1)θ). */
export function groverSuccess(size: number, markedCount: number, iterations: number): number {
  return Math.sin((2 * iterations + 1) * groverAngle(size, markedCount)) ** 2;
}

/**
 * The iteration count ⌊π/(4θ)⌋, about (π/4)√(N/M), which leaves the state
 * within θ of the marked direction: success probability at least 1 − M/N.
 */
export function optimalIterations(size: number, markedCount: number): number {
  return Math.floor(Math.PI / (4 * groverAngle(size, markedCount)));
}

/** The chance that a classical searcher has found a marked item within `looks` distinct boxes. */
export function classicalFoundProbability(size: number, markedCount: number, looks: number): number {
  let missing = 1;
  for (let i = 0; i < looks; i++) {
    if (i >= size - markedCount) return 1;
    missing *= (size - markedCount - i) / (size - i);
  }
  return 1 - missing;
}

/** The average number of boxes a classical searcher opens before the first marked one: (N + 1)/(M + 1). */
export function classicalExpectedLooks(size: number, markedCount: number): number {
  return (size + 1) / (markedCount + 1);
}

/** Draw an index from a probability vector using one uniform random number. */
export function sampleIndex(probabilities: Float64Array, u: number): number {
  let acc = 0;
  for (let i = 0; i < probabilities.length; i++) {
    acc += probabilities[i];
    if (u < acc) return i;
  }
  return probabilities.length - 1;
}

export interface SearchInstance {
  formula: Formula;
  /** marked[i] = 1 when assignment number i satisfies the formula (x₁ is the most significant bit). */
  marked: Uint8Array;
  solutions: number[];
}

/** Which of the 2ⁿ assignments satisfy the clause, in the numbering of `assignmentFromIndex`. */
function clauseHolds(clause: Clause, n: number, index: number): boolean {
  for (const lit of clause) {
    const bit = (index >> (n - Math.abs(lit))) & 1;
    if ((lit > 0) === (bit === 1)) return true;
  }
  return false;
}

/**
 * A random 3-CNF on n variables with a planted solution and at most
 * `maxSolutions` solutions in all: clauses the planted assignment satisfies
 * are added, keeping only those that rule something out, until few enough
 * assignments survive. Brute force over 2ⁿ, so n ≤ 12 or so.
 */
export function searchInstance(n: number, maxSolutions: number, seed: number): SearchInstance {
  const rng = mulberry32(seed);
  const size = 2 ** n;
  const planted = Math.floor(rng() * size);
  const marked = new Uint8Array(size).fill(1);
  let count = size;
  const clauses: Clause[] = [];
  while (count > maxSolutions) {
    const vars = new Set<number>();
    while (vars.size < 3) vars.add(1 + Math.floor(rng() * n));
    const clause = [...vars].sort((a, b) => a - b).map((v) => (rng() < 0.5 ? -v : v));
    if (!clauseHolds(clause, n, planted)) continue;
    let removed = 0;
    for (let i = 0; i < size; i++) {
      if (marked[i] && !clauseHolds(clause, n, i)) {
        marked[i] = 0;
        removed++;
      }
    }
    if (removed === 0) continue;
    count -= removed;
    clauses.push(clause);
  }
  const solutions: number[] = [];
  for (let i = 0; i < size; i++) if (marked[i]) solutions.push(i);
  return { formula: { n, clauses }, marked, solutions };
}

// ---------------------------------------------------------------------------
// The quantum Fourier transform of a periodic state
// ---------------------------------------------------------------------------

export interface ComplexVector {
  re: Float64Array;
  im: Float64Array;
}

/**
 * The quantum Fourier transform on a register of Q = 2^q values: amplitude y
 * of the output is (1/√Q) Σ_x e^(2πi·xy/Q) · amplitude x of the input. It is
 * unitary. Computed by a radix-2 fast Fourier transform.
 */
export function fourierTransform(input: ComplexVector): ComplexVector {
  const size = input.re.length;
  if (size < 1 || (size & (size - 1)) !== 0) throw new Error('register size must be a power of two');
  const re = Float64Array.from(input.re);
  const im = Float64Array.from(input.im);
  for (let i = 1, j = 0; i < size; i++) {
    let bit = size >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let len = 2; len <= size; len <<= 1) {
    const angle = (2 * Math.PI) / len;
    const half = len >> 1;
    for (let start = 0; start < size; start += len) {
      for (let k = 0; k < half; k++) {
        const wr = Math.cos(angle * k);
        const wi = Math.sin(angle * k);
        const a = start + k;
        const b = a + half;
        const xr = re[b] * wr - im[b] * wi;
        const xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
      }
    }
  }
  const scale = 1 / Math.sqrt(size);
  for (let i = 0; i < size; i++) {
    re[i] *= scale;
    im[i] *= scale;
  }
  return { re, im };
}

/** The total probability of a complex state. */
export function complexNorm(state: ComplexVector): number {
  let sum = 0;
  for (let i = 0; i < state.re.length; i++) sum += state.re[i] ** 2 + state.im[i] ** 2;
  return sum;
}

/**
 * The comb left in the first register after the second is measured: equal
 * amplitudes at offset, offset + period, offset + 2·period, … below `size`.
 */
export function combState(size: number, period: number, offset: number): ComplexVector {
  const re = new Float64Array(size);
  const teeth = Math.ceil((size - offset) / period);
  const amplitude = 1 / Math.sqrt(teeth);
  for (let x = offset; x < size; x += period) re[x] = amplitude;
  return { re, im: new Float64Array(size) };
}

/** The probability of each outcome y when the Fourier transform of a comb is measured. */
export function combSpectrum(size: number, period: number, offset: number): Float64Array {
  const { re, im } = fourierTransform(combState(size, period, offset));
  const out = new Float64Array(size);
  for (let y = 0; y < size; y++) out[y] = re[y] ** 2 + im[y] ** 2;
  return out;
}

/** The outcomes nearest the multiples of Q/r: round(j·Q/r) for j = 0 … r − 1. */
export function peakLocations(size: number, period: number): number[] {
  return Array.from({ length: period }, (_, j) => Math.round((j * size) / period) % size);
}

// ---------------------------------------------------------------------------
// The classical parts of Shor's algorithm
// ---------------------------------------------------------------------------

/** The moduli offered in the demo: each a product of two distinct odd primes. */
export const SHOR_MODULI = [15, 21, 33, 35, 51, 55, 77, 91] as const;

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

/** base^exponent mod modulus, for moduli below 2²⁶ (so that products stay exact). */
export function modPow(base: number, exponent: number, modulus: number): number {
  let result = 1 % modulus;
  let b = base % modulus;
  let e = exponent;
  while (e > 0) {
    if (e % 2 === 1) result = (result * b) % modulus;
    b = (b * b) % modulus;
    e = Math.floor(e / 2);
  }
  return result;
}

/** The bases a reader may pick: 2 ≤ a ≤ N − 1 with gcd(a, N) = 1. */
export function coprimeBases(modulus: number): number[] {
  const out: number[] = [];
  for (let a = 2; a < modulus; a++) if (gcd(a, modulus) === 1) out.push(a);
  return out;
}

/** The order of a modulo N: the least r ≥ 1 with a^r ≡ 1, found by repeated squaring-free stepping. */
export function multiplicativeOrder(base: number, modulus: number): number {
  if (gcd(base, modulus) !== 1) throw new Error('base must be coprime to the modulus');
  let value = base % modulus;
  let r = 1;
  while (value !== 1) {
    value = (value * base) % modulus;
    r++;
  }
  return r;
}

/** The size of the first register: the least power of two that is at least N². */
export function registerSize(modulus: number): number {
  let size = 1;
  while (size < modulus * modulus) size *= 2;
  return size;
}

export interface Convergent {
  /** The partial quotient that produced this convergent. */
  quotient: number;
  numerator: number;
  denominator: number;
}

/** The continued-fraction convergents of numerator/denominator, in order. */
export function convergents(numerator: number, denominator: number): Convergent[] {
  const out: Convergent[] = [];
  let a = numerator;
  let b = denominator;
  let p0 = 0;
  let p1 = 1;
  let q0 = 1;
  let q1 = 0;
  while (b !== 0) {
    const quotient = Math.floor(a / b);
    [a, b] = [b, a - quotient * b];
    [p0, p1] = [p1, quotient * p1 + p0];
    [q0, q1] = [q1, quotient * q1 + q0];
    out.push({ quotient, numerator: p1, denominator: q1 });
  }
  return out;
}

/** How many small multiples of the continued-fraction denominator the post-processing tries. */
export const MULTIPLES_TRIED = 8;

export interface PeriodReading {
  convergents: Convergent[];
  /** Index into `convergents` of the last one whose denominator is below N, or −1 when y = 0. */
  chosen: number;
  /** That convergent's denominator: a divisor of r when y is next to a peak. */
  candidate: number | null;
  /** The multiple k ≤ MULTIPLES_TRIED of the candidate with a^(k·candidate) ≡ 1, if there is one. */
  multiple: number | null;
  /** k · candidate: an exponent that sends a to 1, checked by modular exponentiation. */
  period: number | null;
}

/**
 * Classical post-processing of one measurement y of a register of Q values.
 * y/Q should be close to j/r, so its continued fraction has a convergent
 * j′/r′ with r′ dividing r. Take the last convergent with denominator below
 * N, then test that denominator and a few small multiples of it (the lowest
 * terms of j/r lose a factor when j and r share one).
 */
export function readPeriod(y: number, size: number, modulus: number, base: number): PeriodReading {
  const list = convergents(y, size);
  if (y === 0) return { convergents: list, chosen: -1, candidate: null, multiple: null, period: null };
  let chosen = 0;
  for (let i = 0; i < list.length; i++) if (list[i].denominator < modulus) chosen = i;
  const candidate = list[chosen].denominator;
  for (let k = 1; k <= MULTIPLES_TRIED && k * candidate < modulus; k++) {
    if (modPow(base, k * candidate, modulus) === 1) return { convergents: list, chosen, candidate, multiple: k, period: k * candidate };
  }
  return { convergents: list, chosen, candidate, multiple: null, period: null };
}

/**
 * The exact chance that one run of the quantum part followed by `readPeriod`
 * returns the true order r: the sum of the spectrum over the outcomes y for
 * which it does.
 */
export function recoveryProbability(modulus: number, base: number, spectrum?: Float64Array): number {
  const size = registerSize(modulus);
  const r = multiplicativeOrder(base, modulus);
  const probabilities = spectrum ?? combSpectrum(size, r, 0);
  let total = 0;
  for (let y = 0; y < size; y++) {
    if (probabilities[y] < 1e-12) continue;
    if (readPeriod(y, size, modulus, base).period === r) total += probabilities[y];
  }
  return total;
}

export type FactorOutcome =
  | { kind: 'factors'; half: number; factors: [number, number] }
  | { kind: 'odd-period' }
  | { kind: 'minus-one'; half: number }
  | { kind: 'not-the-order' };

/**
 * The last step of Shor's algorithm. With r the order of a modulo N: if r is
 * even and a^(r/2) is not −1 modulo N, then gcd(a^(r/2) − 1, N) and
 * gcd(a^(r/2) + 1, N) are non-trivial factors. Otherwise this base fails.
 * (If `period` is a proper multiple of the order, a^(period/2) may be 1,
 * which gives nothing: reported as 'not-the-order'.)
 */
export function extractFactors(modulus: number, base: number, period: number): FactorOutcome {
  if (period % 2 === 1) return { kind: 'odd-period' };
  const half = modPow(base, period / 2, modulus);
  if (half === modulus - 1) return { kind: 'minus-one', half };
  if (half === 1) return { kind: 'not-the-order' };
  const p = gcd(half - 1, modulus);
  const q = gcd(half + 1, modulus);
  return { kind: 'factors', half, factors: p < q ? [p, q] : [q, p] };
}

export interface BaseVerdict {
  base: number;
  period: number;
  outcome: FactorOutcome;
}

/** Every base coprime to N with its order and whether factor extraction works for it. */
export function baseVerdicts(modulus: number): BaseVerdict[] {
  return coprimeBases(modulus).map((base) => {
    const period = multiplicativeOrder(base, modulus);
    return { base, period, outcome: extractFactors(modulus, base, period) };
  });
}

// ---------------------------------------------------------------------------
// Scaling models (base-10 logarithms of abstract operation counts)
// ---------------------------------------------------------------------------

const LOG10_2 = Math.log10(2);

/** Trying all 2^bits candidates. */
export function log10ExhaustiveSearch(bits: number): number {
  return bits * LOG10_2;
}

/** Grover-style search over 2^bits candidates: (π/4)·2^(bits/2) oracle calls. */
export function log10GroverSearch(bits: number): number {
  return Math.log10(Math.PI / 4) + (bits / 2) * LOG10_2;
}

/** Trial division of a `bits`-bit number: up to √N = 2^(bits/2) divisions. */
export function log10TrialDivision(bits: number): number {
  return (bits / 2) * LOG10_2;
}

/**
 * The general number field sieve, the best known classical factoring method:
 * heuristically exp((64/9)^(1/3) (ln N)^(1/3) (ln ln N)^(2/3)) operations,
 * with the lower-order term dropped.
 */
export function log10NumberFieldSieve(bits: number): number {
  const lnN = bits * Math.LN2;
  return (Math.cbrt(64 / 9) * Math.cbrt(lnN) * Math.log(lnN) ** (2 / 3)) / Math.LN10;
}

/** Shor's algorithm on a `bits`-bit number: on the order of bits³ elementary operations (constant taken as 1). */
export function log10Shor(bits: number): number {
  return 3 * Math.log10(bits);
}

/** The base of the best known classical running time for 3-SAT, about 1.307ⁿ. */
export const BEST_3SAT_BASE = 1.307;

/** The best known classical algorithm for 3-SAT on n variables: about 1.307ⁿ. */
export function log10Best3Sat(variables: number): number {
  return variables * Math.log10(BEST_3SAT_BASE);
}
