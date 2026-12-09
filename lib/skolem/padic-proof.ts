/**
 * Helpers for showing the p-adic proof of the Skolem–Mahler–Lech theorem at work, on top of the
 * exact machinery in lib/skolem/padic.ts: valuations along the sequence, the finite differences on
 * one residue class, and what each p-adic zero of a class function turns out to be.
 */
import { ZERO, valuation } from './bigint';
import { type ClassSeries, type PadicZero, PADIC_PRIMES, classSeries, padicZeros, periodModP, rationalFromDigits, termsMod } from './padic';
import { type Recurrence, nthTerm, terms } from './recurrence';

/** The recurrences the p-adic demos offer (ids in lib/skolem/data). */
export const PROOF_PRESETS: readonly string[] = ['berstel', 'fibonacci', 'tribonacci', 'bavencoffe-4'];

export interface UsablePrime {
  p: number;
  /** Mᵀ ≡ I (mod p). */
  T: number;
}

/** The primes from PADIC_PRIMES that do not divide a_k and give a period of at most `maxT`. */
export function usablePrimes(rec: Recurrence, maxT = 200): UsablePrime[] {
  const out: UsablePrime[] = [];
  for (const p of PADIC_PRIMES) {
    const T = periodModP(rec, p, 100_000);
    if (T !== null && T <= maxT) out.push({ p, T });
  }
  return out;
}

/** v_p(u(n)) for n < count (Infinity at a zero), from exact terms capped at `maxDigits` digits. */
export function valuationSeries(rec: Recurrence, p: number, count: number, maxDigits = 4000): number[] {
  const P = BigInt(p);
  return terms(rec, count, maxDigits).values.map((v) => valuation(v, P));
}

/**
 * v_p of the finite differences Δʲf(0), j = 0…J, of f(x) = u(r + Tx), capped at J + 1. The p-adic
 * proof rests on Δʲf(0) = e·Mʳ(Mᵀ − I)ʲv being divisible by pʲ.
 */
export function differenceValuations(rec: Recurrence, p: number, T: number, r: number, J: number): number[] {
  const vals = termsMod(rec, r + T * J + 1, BigInt(p) ** BigInt(J + 1));
  return classSeries(vals, p, T, r, J).differenceValuations;
}

/** The class power series with enough precision to read about `depth` digits of its p-adic zeros. */
export function deepClassSeries(rec: Recurrence, p: number, T: number, r: number, depth = 16): ClassSeries {
  // The precision floor is about J(p − 2)/(p − 1); leave room for the valuations of the coefficients.
  const J = Math.min(90, Math.ceil(((depth + 6) * (p - 1)) / (p - 2)) + 4);
  const vals = termsMod(rec, r + T * J + 1, BigInt(p) ** BigInt(J + 1));
  return classSeries(vals, p, T, r, J);
}

export type ZeroKind =
  /** A natural number: the digits of (n − r)/T end in zeros. */
  | 'natural'
  /** A negative integer n: the digits of (n − r)/T end in (p − 1)s. */
  | 'negative'
  /** A non-integer rational x with n = r + Tx a true zero of the sequence (n is in another class). */
  | 'rational-hit'
  /** A rational x that does not give a zero of the sequence. */
  | 'rational'
  /** No repeating pattern in the digits computed: as far as the computation sees, not rational. */
  | 'unrecognised';

export interface ZeroReading {
  digits: number[];
  kind: ZeroKind;
  /** x = num/den when the digits repeat. */
  x: { num: bigint; den: bigint } | null;
  /** The integer n = r + Tx, when it is one. */
  n: number | null;
}

/**
 * What one p-adic zero of the class function f(x) = u(r + Tx) is. `zerosFound` lists the zeros an
 * exact search found (negative ones included); an integer n = r + Tx outside that list is checked
 * exactly when it is a natural number below 10⁶.
 */
export function readZero(rec: Recurrence, z: PadicZero, p: number, T: number, r: number, zerosFound: readonly number[]): ZeroReading {
  if (z.natural !== null) return { digits: z.digits, kind: 'natural', x: { num: BigInt((z.natural - r) / T), den: BigInt(1) }, n: z.natural };
  const x = rationalFromDigits(z.digits, p);
  if (!x) return { digits: z.digits, kind: 'unrecognised', x: null, n: null };
  const top = BigInt(r) * x.den + BigInt(T) * x.num;
  if (top % x.den !== ZERO) return { digits: z.digits, kind: 'rational', x, n: null };
  const n = Number(top / x.den);
  const isZero = zerosFound.includes(n) || (n >= 0 && n < 1e6 && nthTerm(rec, n) === ZERO);
  if (!isZero) return { digits: z.digits, kind: 'rational', x, n };
  if (x.den === BigInt(1)) return { digits: z.digits, kind: n < 0 ? 'negative' : 'natural', x, n };
  return { digits: z.digits, kind: 'rational-hit', x, n };
}

/** Every p-adic zero of one class, read. Null when the class function vanishes identically or precision runs out. */
export function classZeros(rec: Recurrence, p: number, T: number, r: number, zerosFound: readonly number[], depth = 16): ZeroReading[] | null {
  const s = deepClassSeries(rec, p, T, r, depth);
  const zs = padicZeros(s, depth, zerosFound.filter((n) => n >= 0));
  if (!zs) return null;
  return zs.map((z) => readZero(rec, z, p, T, r, zerosFound));
}
