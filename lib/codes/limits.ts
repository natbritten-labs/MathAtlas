/** Codes to hold up against the Shannon limit. */
import { binomialTail, shannonEbN0, uncodedBer } from './channel';
import { convBound, detourBits, NASA_CODE } from './convolutional';
import { pixelErrorRate } from './hadamard';
import { popcount } from './linear';
import { type Rng } from './random';

export interface BlockCode {
  name: string;
  family: 'repetition' | 'Hamming' | 'Golay' | 'BCH';
  n: number;
  k: number;
  /** Errors repaired for certain. */
  t: number;
}

/** Message bits in the binary BCH code of length 2^m − 1 designed to repair t errors: n less the size of the cyclotomic cosets of 1 … 2t. */
export function bchDimension(m: number, t: number): number {
  const n = 2 ** m - 1;
  const roots = new Set<number>();
  for (let i = 1; i <= 2 * t; i++) for (let j = i; !roots.has(j); j = (2 * j) % n) roots.add(j);
  return n - roots.size;
}
const bch = (m: number, t: number): BlockCode => ({ name: `BCH ${2 ** m - 1}`, family: 'BCH', n: 2 ** m - 1, k: bchDimension(m, t), t });

export const BLOCK_CODES: readonly BlockCode[] = [
  ...[3, 5, 9].map((n) => ({ name: `Say it ${n} times`, family: 'repetition' as const, n, k: 1, t: (n - 1) / 2 })),
  { name: 'Hamming 7', family: 'Hamming', n: 7, k: 4, t: 1 },
  { name: 'Hamming 31', family: 'Hamming', n: 31, k: 26, t: 1 },
  { name: 'Golay 23', family: 'Golay', n: 23, k: 12, t: 3 },
  bch(7, 10), bch(8, 18), bch(10, 57),
];

/** Largest flip rate at which the chance of losing a word stays at or below `target`. */
export function noiseBorne(code: BlockCode, target: number): number {
  let lo = 0;
  let hi = 0.5;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (binomialTail(code.n, mid, code.t) <= target) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** One trial with a codebook of random words: draw it, send a word through flips, pick the nearest. Ties count as errors. */
export function randomBookTrial(n: number, k: number, p: number, rng: Rng): boolean {
  const mask = 2 ** n;
  const sent = Math.floor(rng() * mask);
  let got = sent;
  for (let i = 0; i < n; i++) if (rng() < p) got ^= 1 << i;
  const reach = popcount(got ^ sent);
  for (let w = 1; w < 1 << k; w++) if (popcount(got ^ Math.floor(rng() * mask)) <= reach) return false;
  return true;
}

/** Eb/N0 in dB at which a falling error curve meets a target. */
function crossing(curve: (db: number) => number, target: number): number {
  let lo = -2;
  let hi = 14;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (curve(mid) > target) lo = mid;
    else hi = mid;
  }
  return hi;
}

export interface Milestone {
  name: string;
  year: string;
  /** Bits per second per hertz, counting two ±1 symbols for each. */
  eta: number;
  /** Eb/N0 needed, in dB. */
  db: number;
  source: string;
  computed: boolean;
}

/** What each scheme needs for one wrong bit in 100,000 (one in a million for the last). */
export function milestones(): Milestone[] {
  const spectrum = detourBits(NASA_CODE, 20);
  // In a wrong pixel about half of the six bits are wrong: 32/63 on average.
  return [
    { name: 'No code', year: '', eta: 2, db: crossing(uncodedBer, 1e-5), source: 'exact formula', computed: true },
    { name: 'Mariner’s 32-bit code', year: '1969', eta: 12 / 32, db: crossing((d) => (32 / 63) * pixelErrorRate(d), 1e-5), source: 'computed here by integration', computed: true },
    { name: '64-state convolutional', year: '1977', eta: 1, db: crossing((d) => convBound(spectrum, d), 1e-5), source: 'computed here with the union bound', computed: true },
    { name: 'The same inside Reed–Solomon', year: '1977', eta: 223 / 255, db: 2.3, source: 'Costello and Forney, 2007', computed: false },
    { name: 'Turbo code', year: '1993', eta: 1, db: 0.7, source: 'Berrou, Glavieux and Thitimajshima, 1993', computed: false },
    { name: 'LDPC, ten million bits long', year: '2001', eta: 1, db: 0.23, source: 'Chung, Forney, Richardson and Urbanke, 2001', computed: false },
  ];
}

export const gapToWall = (m: { eta: number; db: number }): number => m.db - shannonEbN0(m.eta);
