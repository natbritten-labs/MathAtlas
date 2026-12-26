/**
 * The doubling map x → 2x (keep the part after the point), in exact arithmetic and as a computer does it,
 * and small tests that tell chaos from things that only look like it.
 */
import { makeRng } from '@/lib/mechanics/numerics';

/** An exact number in [0, 1). */
export interface Exact {
  n: bigint;
  d: bigint;
}
const MAX_DIGITS = 60;

/** Reads "0.3", ".3" or "1/7". Returns a message instead when it cannot. */
export function parseStart(text: string): Exact | string {
  const t = text.trim().replace(/\s+/g, '');
  if (!t) return 'Type a number between 0 and 1.';
  if (t.length > MAX_DIGITS + 4) return `At most ${MAX_DIGITS} digits, please.`;
  const f = /^(\d+)\/(\d+)$/.exec(t);
  if (f) {
    const [n, d] = [BigInt(f[1]), BigInt(f[2])];
    if (d === BigInt(0)) return 'Nothing can be divided by zero.';
    if (n >= d) return 'The fraction has to be less than 1.';
    return { n, d };
  }
  const m = /^(?:0+)?\.(\d+)$/.exec(t) ?? (/^0+$/.test(t) ? ['', '0'] : null);
  if (m) return { n: BigInt(m[1]), d: BigInt(10) ** BigInt(m[1].length) };
  if (/^\d*\.?\d*$/.test(t)) return 'It has to be at least 0 and less than 1.';
  return 'Type a number such as 0.3, or a fraction such as 1/7.';
}

export const toNumber = ({ n, d }: Exact): number => Number((n * BigInt(10) ** BigInt(18)) / d) / 1e18;

/** Binary digits of x after the point: each doubling moves one of them in front of the point. */
export function binaryDigits({ n, d }: Exact, count: number): number[] {
  const out: number[] = [];
  let r = n;
  for (let i = 0; i < count; i++) {
    r *= BigInt(2);
    out.push(r >= d ? 1 : 0);
    if (r >= d) r -= d;
  }
  return out;
}

export interface DoublingRow {
  exact: number;
  float: number;
}
/** The exact orbit beside the one that double precision gives. */
export function doublingOrbit(x: Exact, steps: number): DoublingRow[] {
  let r = x.n;
  let f = Number(x.n) / Number(x.d);
  const out: DoublingRow[] = [];
  for (let i = 0; i <= steps; i++) {
    out.push({ exact: toNumber({ n: r, d: x.d }), float: f });
    r = (BigInt(2) * r) % x.d;
    f = (2 * f) % 1;
  }
  return out;
}

/** Steps before the exact orbit starts to repeat, and the length of its cycle; null if beyond `limit`. */
export function exactCycle({ n, d }: Exact, limit = 5000): { lead: number; period: number } | null {
  const seen = new Map<bigint, number>();
  let r = n;
  for (let i = 0; i <= limit; i++) {
    const at = seen.get(r);
    if (at !== undefined) return { lead: at, period: i - at };
    seen.set(r, i);
    r = (BigInt(2) * r) % d;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Is it chaos?
// ---------------------------------------------------------------------------

export type SuspectId = 'doubling' | 'line' | 'turning' | 'sinking' | 'dice' | 'tent';
export interface Suspect {
  id: SuspectId;
  name: string;
  rule: string;
  /** One step. `coin` gives numbers from outside, used only by the dice. */
  step: (x: number, coin: () => number) => number;
  /** Shown on a circle of length one, or on an endless line. */
  endless?: boolean;
  /** True if the same start always gives the same path. */
  lawful: boolean;
}
export const GOLDEN = (Math.sqrt(5) - 1) / 2;
const wrap = (x: number) => x - Math.floor(x);
export const SUSPECTS: readonly Suspect[] = [
  { id: 'doubling', name: 'Double and wrap', rule: 'double x, keep what is after the point', step: (x) => wrap(2 * x), lawful: true },
  { id: 'line', name: 'Double, no wrap', rule: 'double x', step: (x) => 2 * x, endless: true, lawful: true },
  { id: 'turning', name: 'Turn', rule: 'add 0.618…, keep what is after the point', step: (x) => wrap(x + GOLDEN), lawful: true },
  { id: 'sinking', name: 'Sink', rule: 'go half the way to 0.5', step: (x) => 0.5 + (x - 0.5) / 2, lawful: true },
  { id: 'tent', name: 'Stretch and fold', rule: 'double x; past 1, come back', step: (x) => (x < 0.5 ? 2 * x : 2 - 2 * x), lawful: true },
  { id: 'dice', name: 'Dice', rule: 'jump anywhere, by chance', step: (_x, coin) => coin(), lawful: false },
];
export const suspect = (id: SuspectId): Suspect => SUSPECTS.find((s) => s.id === id)!;

/** Noise in the last digits, so that crowds under x → 2x do not all reach zero when the binary digits run out. */
const DUST = 1e-13;
/** Moves a crowd one step. */
export function moveCrowd(s: Suspect, crowd: Float64Array, coin: () => number): void {
  for (let i = 0; i < crowd.length; i++) {
    const v = s.step(crowd[i], coin);
    crowd[i] = s.endless ? v : Math.min(1 - 1e-15, Math.max(0, v + DUST * (coin() - 0.5)));
  }
}
export function newCrowd(count: number, from: number, width: number): Float64Array {
  return Float64Array.from({ length: count }, (_, i) => from + (width * (i + 0.5)) / count);
}
/** Share of `bins` equal parts of [0, 1) that hold somebody. */
export function coverage(crowd: ArrayLike<number>, bins = 50): number {
  const seen = new Uint8Array(bins);
  for (let i = 0; i < crowd.length; i++) if (crowd[i] >= 0 && crowd[i] < 1) seen[Math.min(bins - 1, Math.floor(crowd[i] * bins))] = 1;
  return seen.reduce((a, b) => a + b, 0) / bins;
}
export interface Verdict {
  lawful: boolean;
  /** Small gaps grow, on average, by this factor a step. */
  stretch: number;
  /** A small crowd stays within a bounded space. */
  bounded: boolean;
  /** A small crowd, started in a hundredth of the space, visits every part of it, and all of them at once. */
  mixes: boolean;
  chaotic: boolean;
}
/** The three tests of the lesson, done by trying it: lawful, stretching, and mixing in a bounded space. */
export function examine(s: Suspect, seed = 3): Verdict {
  const { uniform } = makeRng(seed);
  let sum = 0;
  const [starts, steps, gap] = [60, 12, 1e-9];
  for (let k = 0; k < starts; k++) {
    let x = (k + 0.37) / starts;
    let y = x + gap;
    for (let i = 0; i < steps; i++) {
      [x, y] = [s.step(x, uniform), s.step(y, uniform)];
      let d = Math.abs(y - x);
      if (!s.endless) d = Math.min(d, 1 - d);
      sum += Math.log(Math.max(d, 1e-300) / gap);
      y = x + gap;
    }
  }
  const stretch = s.lawful ? Math.exp(sum / (starts * steps)) : NaN;
  const crowd = newCrowd(4000, 0.3, 0.01);
  for (let i = 0; i < 24; i++) moveCrowd(s, crowd, uniform);
  const bounded = !s.endless;
  const mixes = bounded && coverage(crowd) === 1;
  return { lawful: s.lawful, stretch, bounded, mixes, chaotic: s.lawful && stretch > 1.01 && mixes };
}
