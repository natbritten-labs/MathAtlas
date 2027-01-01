/**
 * The sieve of Eratosthenes as carved screens in sunlight, for the room that opens the module.
 *
 * A row of floor tiles carries the whole numbers from 2 on. One screen for each prime p hangs
 * between the sun and the row. It is closed in front of every multiple of p except p itself, and has a
 * window everywhere else. So light reaches the tile n exactly when no screen in place divides n
 * without being n. Once every prime up to √n has its screen, the lit tiles are the primes.
 *
 * Lengths are in tiles. The tile n lies at (0, 0, −n), x runs across the gallery and y up. The
 * screens are planes that contain the direction of the row and face the sun as squarely as they can.
 */
import { primesUpTo } from '@/lib/abc/factor';
import { twinPrediction } from './hardy-littlewood';
import { primeTable } from './sieve';

/** The primes whose screens are drawn one by one. Larger ones share a frame. */
export const SCREENS = [2, 3, 5, 7, 11, 13] as const;

/** The direction of the sun, not scaled to length 1 */
export const SUN = [0.5, 0.86, -0.16] as const;
/** How far each screen is from the row, and last of all the frame that holds the finer ones */
export const HEIGHTS = [8.9, 8.25, 7.6, 6.95, 6.3, 5.65, 5.0] as const;

const LEVEL = Math.hypot(SUN[0], SUN[1]);
/** The unit normal of every screen, in x and y */
export const FACING = [SUN[0] / LEVEL, SUN[1] / LEVEL] as const;
/** How far along the row a beam moves for each unit it drops towards it */
export const SLANT = SUN[2] / LEVEL;

/** The centre of the window for n in the screen at height h */
export const windowAt = (n: number, h: number): [number, number, number] => [FACING[0] * h, FACING[1] * h, -n + SLANT * h];

/** Does the screen for the prime p stand in the light of n? */
export const blocks = (p: number, n: number) => n % p === 0 && n !== p;

/** The primes that need a screen before every lit tile up to `top` is a prime */
export const screensFor = (top: number) => primesUpTo(Math.max(0, Math.floor(Math.sqrt(top))));

/** Which of n = from, from + 1, … (`count` of them) are shaded by at least one of these screens */
export function shaded(from: number, count: number, primes: readonly number[], out = new Uint8Array(count)): Uint8Array {
  out.fill(0);
  for (const p of primes) {
    for (let n = Math.max(2 * p, Math.ceil(from / p) * p); n < from + count; n += p) out[n - from] = 1;
  }
  return out;
}

export type Gap = 2 | 4 | 6;

const BLOCK = 4096;

/** Every prime up to `top`, and the pairs of primes a fixed gap apart */
export function createLedger(top: number) {
  const table = primeTable(top + 6);
  const tallies = new Map<Gap, Uint32Array>();
  const starts = (n: number, gap: Gap) => n >= 2 && n <= top && table[n] === 1 && table[n + gap] === 1;
  const tally = (gap: Gap) => {
    let sums = tallies.get(gap);
    if (!sums) {
      sums = new Uint32Array(Math.floor(top / BLOCK) + 2);
      for (let n = 0; n <= top; n++) if (starts(n, gap)) sums[Math.floor(n / BLOCK) + 1]++;
      for (let i = 1; i < sums.length; i++) sums[i] += sums[i - 1];
      tallies.set(gap, sums);
    }
    return sums;
  };
  return {
    top,
    isPrime: (n: number) => table[n] === 1,
    starts,
    /** The first pair (p, p + gap) with p ≥ n, as p, or null if the table ends before it */
    next(n: number, gap: Gap): number | null {
      for (let p = Math.max(2, n); p <= top; p++) if (starts(p, gap)) return p;
      return null;
    },
    /** The number of pairs (p, p + gap) with p ≤ x */
    count(x: number, gap: Gap): number {
      const end = Math.min(top, Math.floor(x));
      const block = Math.floor(end / BLOCK);
      let sum = tally(gap)[block];
      for (let n = block * BLOCK; n <= end; n++) if (starts(n, gap)) sum++;
      return sum;
    },
  };
}
export type Ledger = ReturnType<typeof createLedger>;

/**
 * The Hardy–Littlewood estimate for the same count. For gaps of 2 and 4 the constant is 2C₂. For a
 * gap of 6 it is twice as large, because 3 then divides at most one of every three possible
 * starting places instead of two.
 */
export const expectedPairs = (x: number, gap: Gap) => twinPrediction(x) * (gap === 6 ? 2 : 1);
