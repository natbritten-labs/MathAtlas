/**
 * How long would a record twin prime take to test in this browser? Time BigInt squarings modulo
 * numbers of a few thousand bits, fit the growth, and extrapolate to the record's size. A Proth or
 * Riesel test of an n-bit number takes about n squarings.
 */
import { TWIN_RECORDS, recordLog10, type TwinRecord } from './records';

/** Bits in the centre N of a record pair. */
export function recordBits(r: TwinRecord): number {
  return Math.ceil(recordLog10(r) / Math.log10(2));
}

/** Squarings for one test of an N of this many bits (one per bit, roughly). */
export function squaringsFor(bits: number): number {
  return Math.max(1, Math.round(bits));
}

export interface SquaringTiming {
  bits: number;
  /** Milliseconds per modular squaring. */
  ms: number;
}

/** Time modular squarings at the given sizes (each run for about `budgetMs`). */
export function timeSquarings(sizes: readonly number[], budgetMs = 30): SquaringTiming[] {
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  return sizes.map((bits) => {
    const one = BigInt(1);
    const N = (one << BigInt(bits)) - BigInt(159);
    let x = (one << BigInt(bits - 3)) + BigInt(12345);
    let count = 0;
    const t0 = now();
    while (now() - t0 < budgetMs || count < 3) {
      x = (x * x) % N;
      count++;
    }
    return { bits, ms: (now() - t0) / count };
  });
}

/** Fit ms ≈ c·bits^e through the two largest timings; return (c, e). */
export function fitPowerLaw(t: readonly SquaringTiming[]): { c: number; e: number } {
  const a = t[t.length - 2];
  const b = t[t.length - 1];
  const e = Math.log(b.ms / a.ms) / Math.log(b.bits / a.bits);
  const safeE = Number.isFinite(e) ? Math.min(2.2, Math.max(1, e)) : 1.585;
  return { c: b.ms / b.bits ** safeE, e: safeE };
}

/** Estimated milliseconds for one full test of record r, from a power-law fit. */
export function estimateTestMs(r: TwinRecord, fit: { c: number; e: number }): number {
  const bits = recordBits(r);
  return squaringsFor(bits) * fit.c * bits ** fit.e;
}

export const LARGEST_RECORD = TWIN_RECORDS[0];
