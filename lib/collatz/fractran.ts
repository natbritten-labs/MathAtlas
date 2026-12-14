/**
 * FRACTRAN, John Conway's programming language (Conway, "FRACTRAN: a simple universal programming
 * language for arithmetic", in Cover and Gopinath (eds.), Open Problems in Communication and
 * Computation, Springer, 1987, pp. 4–26).
 *
 * A program is a list of fractions f₁, f₂, …, f_k. Given n, find the first fᵢ with fᵢ·n a whole
 * number and replace n by fᵢ·n; stop when there is none. Writing n = 2^e₂·3^e₃·5^e₅·…, multiplying
 * by fᵢ adds the exponents of its numerator and subtracts those of its denominator, and "fᵢ·n is
 * whole" means n has at least the denominator's exponents. So the exponents are registers and each
 * fraction is a guarded instruction; that is how FRACTRAN runs any program, and why a map that
 * multiplies n by a fixed fraction on each residue class mod lcm(denominators) — a generalised
 * Collatz map, Conway 1972 — can compute anything.
 *
 * States are kept as exponent vectors, so runs of millions of steps never build huge numbers.
 */

import { ONE } from './core';

export interface Fraction {
  num: bigint;
  den: bigint;
}

export interface Program {
  fractions: Fraction[];
  /** Primes used by the program, ascending. */
  primes: number[];
  /** Per fraction: exponent changes and the exponents its denominator requires, indexed like primes. */
  add: Int32Array[];
  need: Int32Array[];
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

const MAX_FACTOR = 10 ** 12;

/** Prime factorisation of 1 ≤ n ≤ 10¹² by trial division, as [prime, exponent] pairs. */
export function factorise(n: number): [number, number][] {
  if (!Number.isSafeInteger(n) || n < 1 || n > MAX_FACTOR) throw new RangeError('factorise needs 1 ≤ n ≤ 10¹²');
  const out: [number, number][] = [];
  let m = n;
  for (let p = 2; p * p <= m; p += p === 2 ? 1 : 2) {
    if (m % p !== 0) continue;
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e++;
    }
    out.push([p, e]);
  }
  if (m > 1) out.push([m, 1]);
  return out;
}

/**
 * Parse a program such as "17/91, 78/85, 19/51" (commas, spaces or semicolons between fractions; a
 * whole number n means n/1). Numerators and denominators must be from 1 to 10¹²; at most 60 fractions.
 */
export function parseProgram(text: string): ParseResult<Program> {
  const parts = text
    .replace(/[−–]/g, '-')
    .split(/[\s,;]+/)
    .filter(Boolean);
  if (parts.length === 0) return { ok: false, error: 'type at least one fraction, such as 3/2' };
  if (parts.length > 60) return { ok: false, error: 'programs are limited to 60 fractions here' };
  const fractions: Fraction[] = [];
  const factored: { num: [number, number][]; den: [number, number][] }[] = [];
  for (const part of parts) {
    const m = /^(\d{1,13})(?:\/(\d{1,13}))?$/.exec(part);
    if (!m) return { ok: false, error: `“${part.slice(0, 20)}” is not a fraction of whole numbers` };
    const num = Number(m[1]);
    const den = m[2] === undefined ? 1 : Number(m[2]);
    if (num < 1 || den < 1) return { ok: false, error: 'numerators and denominators must be at least 1' };
    if (num > MAX_FACTOR || den > MAX_FACTOR) return { ok: false, error: 'numerators and denominators are limited to 10¹² here' };
    fractions.push({ num: BigInt(num), den: BigInt(den) });
    factored.push({ num: factorise(num), den: factorise(den) });
  }
  const primeSet = new Set<number>();
  for (const f of factored) for (const [p] of [...f.num, ...f.den]) primeSet.add(p);
  const primes = [...primeSet].sort((a, b) => a - b);
  const at = new Map(primes.map((p, i) => [p, i]));
  const add: Int32Array[] = [];
  const need: Int32Array[] = [];
  for (const f of factored) {
    const a = new Int32Array(primes.length);
    const d = new Int32Array(primes.length);
    for (const [p, e] of f.num) a[at.get(p) as number] += e;
    for (const [p, e] of f.den) {
      a[at.get(p) as number] -= e;
      d[at.get(p) as number] += e;
    }
    add.push(a);
    need.push(d);
  }
  return { ok: true, value: { fractions, primes, add, need } };
}

/**
 * Parse an input such as "2", "72", "2^3 3^2", "2^5 * 3^4" or "2³·3²" into exponents over the
 * program's primes. Primes the program never uses are not allowed (they would never change).
 * Exponents are limited to a million.
 */
export function parseInput(text: string, program: Program): ParseResult<Int32Array> {
  const cleaned = text
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (s) => '^' + s.replace(/./g, (c) => String('⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))))
    .replace(/[·×*]/g, ' ')
    .trim();
  if (!cleaned) return { ok: false, error: 'type a starting number, such as 2 or 2^3 3^2' };
  const exps = new Int32Array(program.primes.length);
  const at = new Map(program.primes.map((p, i) => [p, i]));
  const tokens = cleaned.split(/\s+/);
  for (const token of tokens) {
    const m = /^(\d{1,13})(?:\^(\d{1,7}))?$/.exec(token);
    if (!m) return { ok: false, error: `“${token.slice(0, 20)}” is not a number or a power such as 2^3` };
    const base = Number(m[1]);
    const e = m[2] === undefined ? 1 : Number(m[2]);
    if (base < 1 || base > MAX_FACTOR) return { ok: false, error: 'bases must be from 1 to 10¹²' };
    if (e > 1_000_000) return { ok: false, error: 'exponents are limited to a million' };
    for (const [p, k] of factorise(base)) {
      const i = at.get(p);
      if (i === undefined) return { ok: false, error: `the program never uses the prime ${p}, so it cannot appear in the input` };
      exps[i] += k * e;
      if (exps[i] > 1_000_000) return { ok: false, error: 'exponents are limited to a million' };
    }
  }
  return { ok: true, value: exps };
}

/** Index of the first fraction that applies to the state, or −1 if the program halts. */
export function firstApplicable(program: Program, state: Int32Array): number {
  outer: for (let i = 0; i < program.need.length; i++) {
    const need = program.need[i];
    for (let j = 0; j < need.length; j++) if (state[j] < need[j]) continue outer;
    return i;
  }
  return -1;
}

export interface Run {
  state: Int32Array;
  steps: number;
  halted: boolean;
  /** For each time the state became a power of 2 (only the exponent of 2 non-zero): [step, exponent]. */
  powersOfTwo: [number, number][];
  /** Index of the fraction used at the last step, or −1. */
  lastFraction: number;
}

export function startRun(program: Program, input: Int32Array): Run {
  return { state: Int32Array.from(input), steps: 0, halted: false, powersOfTwo: [], lastFraction: -1 };
}

/**
 * Take up to `budget` steps (mutates and returns the run). Stops early on halting, when `maxSteps`
 * is reached, or when an exponent would pass `maxExponent`.
 */
export function advanceRun(program: Program, run: Run, budget = 100_000, { maxSteps = 50_000_000, maxExponent = 10_000_000 } = {}): Run {
  const two = program.primes.indexOf(2);
  const s = run.state;
  const end = Math.min(maxSteps, run.steps + budget);
  while (run.steps < end && !run.halted) {
    const i = firstApplicable(program, s);
    if (i < 0) {
      run.halted = true;
      break;
    }
    const add = program.add[i];
    let big = false;
    for (let j = 0; j < s.length; j++) {
      s[j] += add[j];
      if (s[j] > maxExponent) big = true;
    }
    run.steps++;
    run.lastFraction = i;
    if (two >= 0 && s[two] > 0) {
      let only = true;
      for (let j = 0; j < s.length && only; j++) if (j !== two && s[j] !== 0) only = false;
      if (only) run.powersOfTwo.push([run.steps, s[two]]);
    }
    if (big) break;
  }
  return run;
}

/** The state as a number, if it has at most `maxDigits` digits; otherwise null. */
export function stateValue(program: Program, state: Int32Array, maxDigits = 400): bigint | null {
  let log10 = 0;
  for (let j = 0; j < state.length; j++) log10 += state[j] * Math.log10(program.primes[j]);
  if (log10 > maxDigits) return null;
  let v = ONE;
  for (let j = 0; j < state.length; j++) v *= BigInt(program.primes[j]) ** BigInt(state[j]);
  return v;
}

/** The state written as a product of prime powers, such as "2³ · 5 · 7²", or "1". */
export function stateText(program: Program, state: Int32Array): string {
  const sup = (e: number) => (e === 1 ? '' : String(e).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]));
  const parts: string[] = [];
  for (let j = 0; j < state.length; j++) if (state[j] > 0) parts.push(`${program.primes[j]}${sup(state[j])}`);
  return parts.length ? parts.join(' · ') : '1';
}

/** Least common multiple of the denominators: the modulus of the equivalent generalised Collatz map. */
export function modulus(program: Program): bigint {
  const g = (a: bigint, b: bigint): bigint => (b === BigInt(0) ? a : g(b, a % b));
  return program.fractions.reduce((m, f) => (m / g(m, f.den)) * f.den, ONE);
}

/** Conway's PRIMEGAME (1987): started at 2, the powers of 2 it reaches are exactly 2^p for the primes p, in order. */
export const PRIMEGAME = '17/91, 78/85, 19/51, 23/38, 29/33, 77/29, 95/23, 77/19, 1/17, 11/13, 13/11, 15/2, 1/7, 55/1';

/** Addition: from 2^a·3^b the single fraction 3/2 moves every 2 into the 3s, halting at 3^(a+b). */
export const ADDITION = '3/2';

/** Multiplication: from 2^a·3^b this halts at 5^(ab). */
export const MULTIPLICATION = '455/33, 11/13, 1/11, 3/7, 11/2, 1/3';
