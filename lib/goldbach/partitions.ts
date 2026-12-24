/**
 * Writing an even number as a sum of two primes, counted exactly.
 *
 * Two counts are used throughout, and they are different numbers:
 *  - ways(n): unordered, p ≤ q, so 10 = 3 + 7 = 5 + 5 has 2 ways (OEIS A045917 at n/2);
 *  - ordered(n): ordered pairs (p, q), so 10 has 3 (3 + 7, 7 + 3, 5 + 5).
 * They are related by ordered = 2·ways, less one when n/2 is prime.
 *
 * `waysDirect` counts by running through pairs of primes; `waysByConvolution` squares the Fourier
 * transform of the row of primes. They share nothing but the sieve, and the tests hold them equal.
 */
import { fftInPlace } from '@/lib/fourier/fft';
import { primeTable } from '@/lib/twin-primes/sieve';

export { primeTable } from '@/lib/twin-primes/sieve';

/** The primes marked in a table. */
export function primesIn(table: Uint8Array): number[] {
  const out: number[] = [];
  for (let i = 2; i < table.length; i++) if (table[i]) out.push(i);
  return out;
}

/** Every pair p ≤ q of primes with p + q = n, smallest p first. The table must reach n. */
export function pairsOf(n: number, table: Uint8Array): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 2; 2 * p <= n; p++) if (table[p] && table[n - p]) out.push([p, n - p]);
  return out;
}

/** The number of unordered pairs, without listing them. */
export function waysOf(n: number, table: Uint8Array): number {
  let count = 0;
  if (n % 2) return n > 4 && table[n - 2] ? 1 : 0;
  if (n === 4) return 1;
  for (let p = 3; 2 * p <= n; p += 2) count += table[p] & table[n - p];
  return count;
}

/** ways(n) for every n ≤ N, by adding one for each pair of primes. About (N/log N)²/4 steps. */
export function waysDirect(N: number): Uint32Array {
  const primes = primesIn(primeTable(N));
  const out = new Uint32Array(N + 1);
  for (let i = 0; i < primes.length; i++) {
    const p = primes[i];
    if (2 * p > N) break;
    for (let j = i; j < primes.length; j++) {
      const n = p + primes[j];
      if (n > N) break;
      out[n]++;
    }
  }
  return out;
}

export const nextPowerOfTwo = (n: number): number => 2 ** Math.ceil(Math.log2(Math.max(1, n)));

/** ordered(n) for every n ≤ N by one convolution. The rounding error stays far below a half for N ≤ 2²¹. */
export function orderedByConvolution(N: number, table = primeTable(N)): Uint32Array {
  // Long enough that sums up to 2N do not wrap round onto the first N entries.
  const size = nextPowerOfTwo(2 * N + 2);
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let i = 0; i <= N; i++) re[i] = table[i];
  fftInPlace(re, im);
  for (let i = 0; i < size; i++) {
    const a = re[i];
    const b = im[i];
    re[i] = a * a - b * b;
    im[i] = 2 * a * b;
  }
  fftInPlace(re, im, true);
  const out = new Uint32Array(N + 1);
  for (let i = 0; i <= N; i++) out[i] = Math.round(re[i]);
  return out;
}

export function waysByConvolution(N: number): Uint32Array {
  const table = primeTable(N);
  const out = orderedByConvolution(N, table);
  for (let n = 0; n <= N; n++) out[n] = (out[n] + (n % 2 === 0 ? table[n / 2] : 0)) / 2;
  return out;
}

/** The smallest prime p with n − p prime, or 0 if there is none (never seen for even n ≥ 4). */
export function smallestPart(n: number, table: Uint8Array): number {
  for (let p = 2; 2 * p <= n; p++) if (table[p] && table[n - p]) return p;
  return 0;
}

export interface PartRecord {
  n: number;
  p: number;
}

/** Even numbers whose smallest part beats that of every smaller even number, up to N. */
export function partRecords(N: number): PartRecord[] {
  const table = primeTable(N);
  const out: PartRecord[] = [];
  let best = 0;
  for (let n = 4; n <= N; n += 2) {
    const p = smallestPart(n, table);
    if (p > best) out.push({ n, p: (best = p) });
  }
  return out;
}

export interface WindowCheck {
  /** Even numbers checked, all of them split. */
  checked: number;
  /** The largest smallest-prime needed. */
  hardest: PartRecord;
  /** Numbers no prime below the cap could split; none has ever been found. */
  missed: number;
}

/** Split every even number from `start` on, `count` of them, with one sieve over the window. For start ≤ 10¹³. */
export function checkWindow(start: number, count: number): WindowCheck {
  const reach = Math.min(start - 2, 10_000);
  const first = start - reach;
  const size = reach + 2 * count;
  const open = new Uint8Array(size).fill(1);
  const last = first + size - 1;
  for (const q of primesIn(primeTable(Math.floor(Math.sqrt(last))))) {
    for (let m = Math.max(q * q, Math.ceil(first / q) * q); m <= last; m += q) open[m - first] = 0;
  }
  const primes = primesIn(primeTable(reach));
  const hardest = { n: start, p: 0 };
  let missed = 0;
  for (let k = 0; k < count; k++) {
    const at = reach + 2 * k;
    let found = 0;
    for (const p of primes) {
      if (open[at - p]) {
        found = p;
        break;
      }
    }
    if (!found) missed++;
    if (found > hardest.p) {
      hardest.n = start + 2 * k;
      hardest.p = found;
    }
  }
  return { checked: count, hardest, missed };
}
