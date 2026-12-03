/**
 * The quantum threat: the classical half of Shor's algorithm (factoring reduces to finding the period
 * of aˣ mod N), an exact small simulation of what the quantum half would measure, continued fractions
 * to read the period off a measurement, Grover's square-root speed-up and how badly it parallelises,
 * Mosca's inequality, and published resource estimates and experimental records (as of November 2026).
 *
 * Plain JavaScript numbers are used throughout: N is at most MAX_N, so every product of two residues
 * stays below 2³² and every value is an exact integer.
 */

import type { Rng } from './random';

/** The largest N the period demos accept (products of residues stay well inside exact doubles). */
export const MAX_N = 1023;

const gcdNum = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

/** a^e mod n for small non-negative integers (n ≤ MAX_N). */
export function powMod(a: number, e: number, n: number): number {
  if (n === 1) return 0;
  let result = 1;
  let base = ((a % n) + n) % n;
  let k = e;
  while (k > 0) {
    if (k & 1) result = (result * base) % n;
    base = (base * base) % n;
    k = Math.floor(k / 2);
  }
  return result;
}

function isPrimeNum(n: number): boolean {
  if (n < 2) return false;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
  return true;
}

/** True if n is a power of a single prime (p, p², …). */
function isPrimePower(n: number): boolean {
  for (let p = 2; p <= n; p++) {
    if (n % p === 0) {
      let m = n;
      while (m % p === 0) m /= p;
      return m === 1;
    }
  }
  return false;
}

/** Why a choice of N cannot be used, or null if it is a fair target (odd, composite, not a prime power). */
export function unsuitableN(N: number): string | null {
  if (!Number.isInteger(N) || N < 15) return 'N must be a whole number of at least 15.';
  if (N > MAX_N) return `N must be at most ${MAX_N} here.`;
  if (N % 2 === 0) return 'N is even: 2 is a factor already, no quantum computer needed.';
  if (isPrimeNum(N)) return 'N is prime: there is nothing to factor.';
  if (isPrimePower(N)) return 'N is a prime power: a classical root test splits it, and order finding is not needed.';
  return null;
}

/** The odd products of two distinct primes offered in the demo, and accepted as N. */
export const DEMO_NS = [15, 21, 33, 35, 39, 51, 55, 77, 91, 143, 187, 221, 247, 323, 391, 437, 667, 899, 1003];

type OrderFailure = 'lucky' | 'odd' | 'minus-one' | 'invalid';

export interface OrderFindingResult {
  N: number;
  a: number;
  /** gcd(a, N): if this is above 1 the factor is found without any period. */
  g: number;
  /** a⁰, a¹, …, aʳ⁻¹ mod N (empty if a shares a factor with N). */
  sequence: number[];
  /** The period: the least r > 0 with aʳ ≡ 1 (mod N); null if a shares a factor with N. */
  r: number | null;
  /** a^(r/2) mod N, when r is even. */
  half: number | null;
  /** gcd(a^(r/2) − 1, N) and gcd(a^(r/2) + 1, N), when a^(r/2) ≢ −1. */
  gcds: [number, number] | null;
  /** The two factors found, smaller first, or null. */
  factors: [number, number] | null;
  /** Why this a does not give the factors through the period (null when it does). */
  failure: OrderFailure | null;
  reason: string;
}

/**
 * The classical reduction at the heart of Shor's algorithm. For a coprime to N, find the period r of
 * aˣ mod N (here by stepping, which takes r multiplications: exponential in the number of digits in
 * general; the quantum computer's job is to find r quickly). If r is even and a^(r/2) ≢ −1, then
 * gcd(a^(r/2) − 1, N) and gcd(a^(r/2) + 1, N) are proper factors of N.
 */
export function orderFindingReduction(N: number, a: number): OrderFindingResult {
  const base: OrderFindingResult = { N, a, g: 0, sequence: [], r: null, half: null, gcds: null, factors: null, failure: 'invalid', reason: '' };
  const bad = unsuitableN(N);
  if (bad) return { ...base, reason: bad };
  if (!Number.isInteger(a) || a < 2 || a > N - 2) return { ...base, reason: `Choose a between 2 and ${N - 2}.` };
  const g = gcdNum(a, N);
  if (g > 1) {
    const f: [number, number] = [Math.min(g, N / g), Math.max(g, N / g)];
    return {
      ...base,
      g,
      factors: f,
      failure: 'lucky',
      reason: `gcd(${a}, ${N}) = ${g} already: a lucky guess shares a factor with N, so no period is needed.`,
    };
  }
  const sequence: number[] = [];
  let v = 1;
  do {
    sequence.push(v);
    v = (v * a) % N;
  } while (v !== 1 && sequence.length <= N);
  const r = sequence.length;
  if (r % 2 === 1) {
    return { ...base, g, sequence, r, failure: 'odd', reason: `The period r = ${r} is odd, so a^(r/2) is not a whole power. Try another a.` };
  }
  const half = powMod(a, r / 2, N);
  if (half === N - 1) {
    return {
      ...base,
      g,
      sequence,
      r,
      half,
      failure: 'minus-one',
      reason: `a^(r/2) = ${half} ≡ −1 (mod ${N}), so gcd(a^(r/2) + 1, N) = N and gcd(a^(r/2) − 1, N) = 1: no split. Try another a.`,
    };
  }
  const p = gcdNum(half - 1, N);
  const q = gcdNum(half + 1, N);
  // half ≢ ±1 and half² ≡ 1 guarantee both are proper factors; the product need not be N when N has
  // more than two prime factors, so report p and N/p.
  const f: [number, number] = [Math.min(p, N / p), Math.max(p, N / p)];
  return {
    ...base,
    g,
    sequence,
    r,
    half,
    gcds: [p, q],
    factors: q > 1 && q < N && p > 1 && p < N ? f : null,
    failure: null,
    reason: `r = ${r} is even and a^(r/2) = ${half} ≢ ±1, so gcd(${half} − 1, ${N}) = ${p} and gcd(${half} + 1, ${N}) = ${q} split N.`,
  };
}

/**
 * The share of a in (ℤ/N)ˣ (all residues coprime to N, including 1 and N − 1) for which the period
 * gives a factor. For odd N with k ≥ 2 distinct prime factors this is at least 1 − 1/2^(k−1) ≥ 1/2.
 */
export function successFraction(N: number): { good: number; total: number; fraction: number } | null {
  if (unsuitableN(N)) return null;
  let good = 0;
  let total = 0;
  for (let a = 1; a < N; a++) {
    if (gcdNum(a, N) !== 1) continue;
    total++;
    if (a === 1 || a === N - 1) continue;
    if (orderFindingReduction(N, a).failure === null) good++;
  }
  return { good, total, fraction: total ? good / total : 0 };
}

/** A small a coprime to N whose period splits N, found by the seeded generator (for "random a"). */
export function randomCoprime(N: number, rng: Rng): number | null {
  if (unsuitableN(N)) return null;
  for (let tries = 0; tries < 200; tries++) {
    const a = 2 + Math.floor(rng() * (N - 3));
    if (gcdNum(a, N) === 1) return a;
  }
  return null;
}

// ---------------------------------------------------------------------------------------------
// The quantum part, simulated exactly at toy size.

/** Q = 2ᵗ with N² ≤ Q < 2N², the size of the period-finding register in Shor's algorithm. */
export function registerSize(N: number): { t: number; Q: number } {
  let t = 0;
  while (2 ** t < N * N) t++;
  return { t, Q: 2 ** t };
}

/** The largest register the simulation will build: 2²⁰ outcomes (8 MB of probabilities), enough for N up to 1023. */
const MAX_QUBITS = 20;

/**
 * |Σ_{k<M} e^{2πi·k·c/Q}|², with c = r·y mod Q given exactly as an integer, so the peaks (c = 0) are
 * exactly M² and not spoiled by rounding.
 */
function geometricPower(M: number, c: number, Q: number): number {
  if (c === 0) return M * M;
  const theta = (Math.PI * c) / Q;
  const s = Math.sin(theta);
  const sm = Math.sin(M * theta);
  return (sm * sm) / (s * s);
}

export interface ShorDistribution {
  N: number;
  a: number;
  r: number;
  t: number;
  Q: number;
  /** P(y) for y = 0 … Q − 1; sums to 1. */
  probs: Float64Array;
}

/**
 * The exact output distribution of Shor's period-finding register for f(x) = aˣ mod N with a t-qubit
 * register (Q = 2ᵗ). Start in (1/√Q) Σₓ |x⟩|f(x)⟩ and apply the quantum Fourier transform to the first
 * register. The x with the same value of f are x₀ + kr for k < M(x₀), so
 *
 *   P(y) = (1/Q²) Σ_{x₀ < r} |Σ_{k < M(x₀)} e^{2πi·y·kr/Q}|²
 *
 * (the phase e^{2πi·y·x₀/Q} has modulus 1 and drops out). M(x₀) is ⌊Q/r⌋ + 1 for the first Q mod r
 * offsets and ⌊Q/r⌋ for the rest, so only two geometric sums are needed for each y.
 * Returns null if a is not coprime to N or the register is too large.
 */
export function shorDistribution(N: number, a: number, qubits?: number): ShorDistribution | null {
  const red = orderFindingReduction(N, a);
  if (red.r === null) return null;
  const r = red.r;
  const t = qubits ?? registerSize(N).t;
  if (!Number.isInteger(t) || t < 1 || t > MAX_QUBITS) return null;
  const Q = 2 ** t;
  const m = Math.floor(Q / r);
  const s = Q % r;
  const probs = new Float64Array(Q);
  const Q2 = Q * Q;
  for (let y = 0; y < Q; y++) {
    const c = (r * y) % Q;
    probs[y] = (s * geometricPower(m + 1, c, Q) + (r - s) * geometricPower(m, c, Q)) / Q2;
  }
  return { N, a, r, t, Q, probs };
}

/**
 * The same distribution by brute force: build the state vector and apply the discrete Fourier
 * transform directly, O(Q²). Only for checking shorDistribution on small registers.
 */
export function shorDistributionBrute(N: number, a: number, qubits: number): Float64Array | null {
  if (qubits > 10 || unsuitableN(N) || gcdNum(a, N) !== 1) return null;
  const Q = 2 ** qubits;
  const f = new Array<number>(Q);
  for (let x = 0; x < Q; x++) f[x] = powMod(a, x, N);
  const probs = new Float64Array(Q);
  for (let y = 0; y < Q; y++) {
    const re = new Map<number, number>();
    const im = new Map<number, number>();
    for (let x = 0; x < Q; x++) {
      const phase = (2 * Math.PI * ((x * y) % Q)) / Q;
      re.set(f[x], (re.get(f[x]) ?? 0) + Math.cos(phase));
      im.set(f[x], (im.get(f[x]) ?? 0) + Math.sin(phase));
    }
    let p = 0;
    for (const [v, x] of re) p += x * x + (im.get(v) ?? 0) ** 2;
    probs[y] = p / (Q * Q);
  }
  return probs;
}

/** Draw one measurement y from the distribution with the given generator. */
export function sampleMeasurement(dist: ShorDistribution, rng: Rng): number {
  let u = rng();
  for (let y = 0; y < dist.Q; y++) {
    u -= dist.probs[y];
    if (u < 0) return y;
  }
  // Rounding left a sliver: return the last outcome with any weight.
  for (let y = dist.Q - 1; y >= 0; y--) if (dist.probs[y] > 0) return y;
  return 0;
}

export interface Convergent {
  /** Numerator k and denominator d of the convergent k/d of y/Q. */
  k: number;
  d: number;
}

/** The continued fraction expansion of y/Q, and its convergents. */
export function continuedFraction(y: number, Q: number): { terms: number[]; convergents: Convergent[] } {
  const terms: number[] = [];
  const convergents: Convergent[] = [];
  if (!Number.isInteger(y) || !Number.isInteger(Q) || Q <= 0 || y < 0) return { terms, convergents };
  let num = y;
  let den = Q;
  let [h1, h0] = [1, 0];
  let [k1, k0] = [0, 1];
  while (den !== 0 && terms.length < 64) {
    const q = Math.floor(num / den);
    terms.push(q);
    [h1, h0] = [q * h1 + h0, h1];
    [k1, k0] = [q * k1 + k0, k1];
    convergents.push({ k: h1, d: k1 });
    [num, den] = [den, num - q * den];
  }
  return { terms, convergents };
}

export interface PeriodRecovery {
  y: number;
  Q: number;
  terms: number[];
  /** The convergents with denominator below N, the only candidates for the period. */
  convergents: Convergent[];
  /** The first candidate denominator d with aᵈ ≡ 1 (mod N): the period. Null if none works. */
  period: number | null;
  /** A candidate that divides the true period but is smaller (y/Q was near k/r with gcd(k, r) > 1). */
  divisor: number | null;
  reason: string;
}

/**
 * Shor's classical post-processing: y/Q is within 1/(2Q) of some k/r, and since Q ≥ N² that fraction
 * is a convergent of y/Q's continued fraction. Check each denominator below N: the first d with
 * aᵈ ≡ 1 is the period. It fails honestly when y = 0, or when gcd(k, r) > 1 (then the denominator is
 * only a factor of r), or when the measurement landed away from a peak.
 */
export function continuedFractionPeriod(y: number, Q: number, N: number, a: number): PeriodRecovery {
  const { terms, convergents } = continuedFraction(y, Q);
  const small = convergents.filter((c) => c.d > 0 && c.d < N);
  const out: PeriodRecovery = { y, Q, terms, convergents: small, period: null, divisor: null, reason: '' };
  if (unsuitableN(N) || gcdNum(a, N) !== 1) return { ...out, reason: 'a must be coprime to a suitable N.' };
  if (y === 0) return { ...out, reason: 'y = 0 says only that k = 0: it carries no information about r. Measure again.' };
  for (const c of small) {
    if (powMod(a, c.d, N) === 1) {
      return { ...out, period: c.d, reason: `${c.k}/${c.d} is a convergent of y/Q and a^${c.d} ≡ 1 (mod ${N}), so r = ${c.d}.` };
    }
  }
  const r = orderFindingReduction(N, a).r;
  const div = r ? small.filter((c) => c.d > 1 && r % c.d === 0).pop() : undefined;
  if (div) {
    return {
      ...out,
      divisor: div.d,
      reason: `The closest convergent, ${div.k}/${div.d}, is k/r in lowest terms with k sharing a factor with r: ${div.d} divides the period but a^${div.d} ≢ 1. Measure again.`,
    };
  }
  return { ...out, reason: 'No convergent with denominator below N has aᵈ ≡ 1: this y fell between the peaks. Measure again.' };
}

// ---------------------------------------------------------------------------------------------
// Grover.

export interface GroverCost {
  bits: number;
  machines: number;
  /** log₂ of the classical worst-case number of guesses, 2ⁿ, shared among the machines. */
  classicalLog2: number;
  /** log₂ of Grover's ≈ (π/4)·√(2ⁿ/M) iterations on each of M machines (each searches 1/M of the keys). */
  groverLog2: number;
  /** How many times fewer steps Grover needs than the classical search, per machine, as log₂. */
  speedupLog2: number;
}

/**
 * Exhaustive key search for an n-bit key on M machines. Classically each machine tries 2ⁿ/M keys.
 * Grover's search is inherently serial: splitting the key space M ways leaves each machine
 * (π/4)·√(2ⁿ/M) iterations, so M machines buy only a factor √M, and the advantage over the classical
 * search shrinks to √(2ⁿ/M)·(4/π).
 */
export function groverSpeedup(bits: number, machines = 1): GroverCost | null {
  if (!Number.isFinite(bits) || bits < 1 || bits > 1024 || !Number.isFinite(machines) || machines < 1) return null;
  const m = Math.log2(machines);
  const classicalLog2 = Math.max(0, bits - m);
  const groverLog2 = Math.max(0, Math.log2(Math.PI / 4) + (bits - m) / 2);
  return { bits, machines, classicalLog2, groverLog2, speedupLog2: classicalLog2 - groverLog2 };
}

/** The bits of security left against Grover: an n-bit key needs about 2^(n/2) quantum steps. */
export const groverBits = (bits: number) => bits / 2;

const SECONDS_PER_YEAR = 365.25 * 86400;

/** log₁₀ of the years taken by 2^log2Steps sequential steps at `perSecond` steps per second. */
export function log10Years(log2Steps: number, perSecond: number): number | null {
  if (!Number.isFinite(log2Steps) || !(perSecond > 0)) return null;
  return log2Steps * Math.log10(2) - Math.log10(perSecond) - Math.log10(SECONDS_PER_YEAR);
}

/** How today's primitives fare against a large quantum computer. */
export type QuantumFate = 'broken' | 'halved' | 'holds';

export interface Primitive {
  name: string;
  kind: string;
  /** Classical security in bits (NIST SP 800-57 strengths; NIST IR 8547 for the post-quantum ones). */
  classicalBits: number;
  /** Bits left against the best known quantum attack; 0 when Shor breaks it outright. */
  quantumBits: number;
  fate: QuantumFate;
  attack: string;
  note: string;
}

export const PRIMITIVES: Primitive[] = [
  { name: 'AES-128', kind: 'block cipher', classicalBits: 128, quantumBits: 64, fate: 'halved', attack: 'Grover key search', note: 'About 2⁶⁴ serial quantum steps; NIST still counts AES-128 as Category 1.' },
  { name: 'AES-256', kind: 'block cipher', classicalBits: 256, quantumBits: 128, fate: 'halved', attack: 'Grover key search', note: 'The usual advice for data that must stay secret for decades.' },
  { name: 'SHA-256', kind: 'hash', classicalBits: 128, quantumBits: 128, fate: 'holds', attack: 'collisions: BHT in theory', note: 'Preimages fall from 2²⁵⁶ to 2¹²⁸ by Grover. For collisions BHT needs 2⁸⁵ queries but as much memory, which is no better than classical parallel search.' },
  { name: 'RSA-2048', kind: 'encryption, signatures', classicalBits: 112, quantumBits: 0, fate: 'broken', attack: 'Shor (factoring)', note: 'Polynomial time on a large fault-tolerant quantum computer.' },
  { name: 'RSA-3072', kind: 'encryption, signatures', classicalBits: 128, quantumBits: 0, fate: 'broken', attack: 'Shor (factoring)', note: 'A bigger key barely slows Shor: the cost grows like the cube of the size.' },
  { name: 'DH-2048', kind: 'key exchange', classicalBits: 112, quantumBits: 0, fate: 'broken', attack: 'Shor (discrete log)', note: 'Recorded exchanges can be decrypted later.' },
  { name: 'ECDH P-256', kind: 'key exchange', classicalBits: 128, quantumBits: 0, fate: 'broken', attack: 'Shor on curves', note: 'Estimates need fewer qubits than RSA-2048.' },
  { name: 'ECDSA secp256k1', kind: 'signatures', classicalBits: 128, quantumBits: 0, fate: 'broken', attack: 'Shor on curves', note: 'Anyone who sees a public key could work out the private key.' },
  { name: 'Ed25519', kind: 'signatures', classicalBits: 128, quantumBits: 0, fate: 'broken', attack: 'Shor on curves', note: 'Same discrete-logarithm problem, on a different curve.' },
  { name: 'ML-KEM-768', kind: 'key exchange (lattice)', classicalBits: 192, quantumBits: 96, fate: 'holds', attack: 'none beyond generic', note: 'NIST Category 3: at least as hard as AES-192 key search, Grover included.' },
  { name: 'ML-DSA-65', kind: 'signatures (lattice)', classicalBits: 192, quantumBits: 96, fate: 'holds', attack: 'none beyond generic', note: 'NIST Category 3.' },
  { name: 'SLH-DSA-128s', kind: 'signatures (hash-based)', classicalBits: 128, quantumBits: 64, fate: 'holds', attack: 'none beyond generic', note: 'Rests only on the hash function; NIST Category 1.' },
];

// ---------------------------------------------------------------------------------------------
// Mosca's inequality.

export interface MoscaResult {
  /** x + y > z: data sent today is already at risk. */
  atRisk: boolean;
  /** z − (x + y): positive is the safety margin, negative the shortfall, in years. */
  margin: number;
  /** For how many years data sent at the end of the migration stays readable to a quantum attacker. */
  exposedYears: number;
}

/**
 * Mosca's inequality. x: how long the data must stay secret; y: how long the migration to
 * post-quantum cryptography takes; z: years until a cryptographically relevant quantum computer.
 * Data sent just before the migration ends (y years from now) must stay secret until y + x; if that
 * is after z, an attacker who records it now can read it then.
 */
export function moscaRisk(x: number, y: number, z: number): MoscaResult | null {
  if (![x, y, z].every((v) => Number.isFinite(v) && v >= 0)) return null;
  const margin = z - (x + y);
  return { atRisk: margin < 0, margin, exposedYears: Math.max(0, -margin) };
}

// ---------------------------------------------------------------------------------------------
// Published estimates and records, checked against the primary sources (as of November 2026).

export interface ResourceEstimate {
  year: number;
  authors: string;
  target: 'RSA-2048' | 'ECC-256';
  /** Physical qubits needed (an upper bound where the paper says "fewer than"), if the paper gives one. */
  physicalQubits: number | null;
  /** Logical (error-corrected) qubits, if the paper gives a count. */
  logicalQubits: number | null;
  time: string;
  assumptions: string;
  /** "fewer than" figures, preprints and other wording to keep beside the number. */
  caveat: string;
  source: string;
  url: string;
}

export const RESOURCE_ESTIMATES: ResourceEstimate[] = [
  {
    year: 2012,
    authors: 'Fowler, Mariantoni, Martinis and Cleland',
    target: 'RSA-2048',
    physicalQubits: 1e9,
    logicalQubits: 4000,
    time: 'about a day (26.7 hours)',
    assumptions: 'surface code; physical error rate about a tenth of the threshold',
    caveat: 'a 2000-bit number; “about a billion physical qubits”',
    source: 'Phys. Rev. A 86, 032324 (2012)',
    url: 'https://arxiv.org/abs/1208.0928',
  },
  {
    year: 2019,
    authors: 'Gidney and Ekerå',
    target: 'RSA-2048',
    physicalQubits: 2e7,
    logicalQubits: null,
    time: 'about 8 hours',
    assumptions: 'surface code; error rate 10⁻³; 1 µs cycle',
    caveat: '20 million noisy qubits',
    source: 'Quantum 5, 433 (2021)',
    url: 'https://arxiv.org/abs/1905.09749',
  },
  {
    year: 2025,
    authors: 'Gidney',
    target: 'RSA-2048',
    physicalQubits: 1e6,
    logicalQubits: null,
    time: 'under a week',
    assumptions: 'surface code on a square grid; error rate 10⁻³; 1 µs cycle; 10 µs reaction time',
    caveat: 'fewer than a million noisy qubits',
    source: 'arXiv 2505.15917 (May 2025)',
    url: 'https://arxiv.org/abs/2505.15917',
  },
  {
    year: 2026,
    authors: 'Webster, Berent, Chandra and others (Iceberg Quantum)',
    target: 'RSA-2048',
    physicalQubits: 1e5,
    logicalQubits: null,
    time: 'about a month',
    assumptions: 'quantum LDPC codes; error rate 10⁻³; 1 µs cycle; 10 µs reaction time',
    caveat: 'fewer than 100,000 physical qubits; a preprint (February 2026)',
    source: 'arXiv 2602.11457 (2026)',
    url: 'https://arxiv.org/abs/2602.11457',
  },
  {
    year: 2017,
    authors: 'Roetteler, Naehrig, Svore and Lauter',
    target: 'ECC-256',
    physicalQubits: null,
    logicalQubits: 2330,
    time: 'about 1.3 × 10¹¹ Toffoli gates',
    assumptions: 'logical-level circuit for a 256-bit prime curve such as P-256: 9n + 2⌈log₂ n⌉ + 10 qubits',
    caveat: 'an upper bound on logical qubits; no physical count',
    source: 'ASIACRYPT 2017',
    url: 'https://arxiv.org/abs/1706.06752',
  },
  {
    year: 2026,
    authors: 'Babbush, Zalcman, Gidney and others (Google Quantum AI)',
    target: 'ECC-256',
    physicalQubits: 5e5,
    logicalQubits: 1200,
    time: 'minutes',
    assumptions: 'superconducting; error rate 10⁻³; planar connectivity; under 90 million Toffoli gates',
    caveat: 'fewer than 1,200 logical and half a million physical qubits; a preprint (March 2026)',
    source: 'arXiv 2603.28846 (2026)',
    url: 'https://arxiv.org/abs/2603.28846',
  },
];

export interface QuantumRecord {
  year: number;
  /** The number factored, as a decimal string, if published. */
  number: string | null;
  bits: number;
  method: string;
  who: string;
  caveat: string;
  source: string;
  url: string;
}

export const QUANTUM_RECORDS: QuantumRecord[] = [
  {
    year: 2001,
    number: '15',
    bits: 4,
    method: 'Shor’s algorithm, 7 qubits in liquid-state NMR',
    who: 'Vandersypen, Steffen, Breyta, Yannoni, Sherwood and Chuang (IBM)',
    caveat: 'the circuit was simplified for this N and a; NMR does not scale',
    source: 'Nature 414, 883 (2001)',
    url: 'https://arxiv.org/abs/quant-ph/0112176',
  },
  {
    year: 2012,
    number: '21',
    bits: 5,
    method: 'Shor’s algorithm with qubit recycling, photonic',
    who: 'Martín-López, Laing, Lawson, Alvarez, Zhou and O’Brien',
    caveat: 'a “compiled” circuit, built using knowledge of the answer',
    source: 'Nature Photonics 6, 773 (2012)',
    url: 'https://arxiv.org/abs/1111.4147',
  },
  {
    year: 2022,
    number: null,
    bits: 48,
    method: 'not Shor: classical lattice reduction plus a variational quantum routine (QAOA), 10 qubits',
    who: 'Yan, Tan and others',
    caveat: 'the authors’ claim that 372 qubits could challenge RSA-2048 has not been shown to scale',
    source: 'arXiv 2212.12372',
    url: 'https://arxiv.org/abs/2212.12372',
  },
];

export interface QuantumDevice {
  year: number;
  name: string;
  qubits: number;
  kind: string;
  url: string;
}

/**
 * Large real devices, for scale only: these are physical qubits of different kinds and qualities,
 * not the error-corrected machines the estimates assume, and not directly comparable with them.
 */
export const QUANTUM_DEVICES: QuantumDevice[] = [
  { year: 2023, name: 'IBM Condor', qubits: 1121, kind: 'superconducting', url: 'https://www.ibm.com/quantum/blog/quantum-roadmap-2033' },
  { year: 2024, name: 'Google Willow', qubits: 105, kind: 'superconducting, error correction below threshold', url: 'https://blog.google/technology/research/google-willow-quantum-chip/' },
  { year: 2025, name: 'Caltech atom array', qubits: 6100, kind: 'neutral atoms held in a tweezer array, not computing together', url: 'https://www.pma.caltech.edu/news/caltech-team-sets-record-with-6100-qubit-array' },
];
