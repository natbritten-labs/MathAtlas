/**
 * Counting arrangements: the arithmetic and the small simulations behind the
 * "Counting Arrangements" lesson.
 *
 * Counts outgrow ordinary numbers at once, so they are kept as natural
 * logarithms and shown as powers of ten. Small cases are enumerated outright,
 * and every walk here moves between arrangements so that all of them are
 * visited equally often; the tests check both.
 */

import { makeRng, type Rng } from '@/lib/mechanics/numerics';
import { ATM, K_B, ZERO_C } from './constants';
import { createGas, stepGas, type Gas } from './gas';
import { RunningMean } from './kinetic';

// ————————————————————————————————————————————————————————————— counting

const TABLE: number[] = [0, 0];

/** ln n!, to rounding: added up for small n, and by Stirling's series beyond. */
export function logFactorial(n: number): number {
  if (n < 0) return NaN;
  if (n <= 256) {
    for (let k = TABLE.length; k <= n; k++) TABLE[k] = TABLE[k - 1] + Math.log(k);
    return TABLE[n];
  }
  const u = 1 / (n * n);
  return n * Math.log(n) - n + 0.5 * Math.log(2 * Math.PI * n) + (1 / 12 - (1 / 360 - u / 1260) * u) / n;
}

/** ln C(n, k): the logarithm of the number of ways of choosing k from n. −∞ if there are none. */
export function logBinomial(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  const small = Math.min(k, n - k);
  if (small <= 30) {
    let s = 0;
    for (let i = 1; i <= small; i++) s += Math.log((n - small + i) / i);
    return s;
  }
  return logFactorial(n) - logFactorial(small) - logFactorial(n - small);
}

/** C(n, k) as an ordinary number; exact while it is below 2⁵³. */
export function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  const small = Math.min(k, n - k);
  let c = 1;
  for (let i = 1; i <= small; i++) c = (c * (n - small + i)) / i;
  return Math.round(c);
}

/** Stirling's approximation to ln n!: n ln n − n, then with ½ ln 2πn, then with 1/12n as well. */
export function stirling(n: number, terms: 0 | 1 | 2 = 0): number {
  let s = n * Math.log(n) - n;
  if (terms >= 1) s += 0.5 * Math.log(2 * Math.PI * n);
  if (terms >= 2) s += 1 / (12 * n);
  return s;
}

/** ln n! less its approximation; from the rest of the series when subtracting would leave only rounding. */
export function stirlingError(n: number, terms: 0 | 1 | 2): number {
  if (n <= 12) return logFactorial(n) - stirling(n, terms);
  const u = 1 / (n * n);
  const beyond = (-(1 / 360) + u * (1 / 1260 - u / 1680)) / (n * n * n);
  if (terms === 2) return beyond;
  const second = 1 / (12 * n) + beyond;
  return terms === 1 ? second : 0.5 * Math.log(2 * Math.PI * n) + second;
}

// ————————————————————————————————————————————————————————————— large numbers as text

/** 10 to a fractional power as "1.27 × 10^{30}", or "10^{30}" if it is whole. */
function scientific(log10: number): string {
  let exponent = Math.floor(log10);
  let mantissa = 10 ** (log10 - exponent);
  if (Number(mantissa.toPrecision(3)) >= 10) {
    mantissa /= 10;
    exponent++;
  }
  const power = `10^{${exponent < 0 ? '−' : ''}${Math.abs(exponent)}}`;
  return Math.abs(mantissa - 1) < 1e-9 ? power : `${mantissa.toPrecision(3)} × ${power}`;
}

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/**
 * A count given by its base-10 logarithm, written to be read. Braces mark an
 * exponent, for MathText or a canvas label: "64", "1.27 × 10^{30}",
 * "10^{3,010,300}", "10^{3.01 × 10²¹}".
 */
export function countText(log10: number): string {
  if (Number.isNaN(log10)) return '—';
  if (log10 === -Infinity) return '0';
  if (log10 < 0) return scientific(log10);
  if (log10 < 7) {
    const value = 10 ** log10;
    const whole = Math.round(value);
    if (Math.abs(value - whole) < 1e-9 * value + 1e-9 || value >= 1000) return whole.toLocaleString('en-US');
    return String(Number(value.toPrecision(3)));
  }
  if (log10 < 1e6) return scientific(log10);
  if (log10 < 1e9) return `10^{${Math.round(log10).toLocaleString('en-US')}}`;
  const power = Math.floor(Math.log10(log10));
  const digits = [...String(power)].map((d) => SUPERSCRIPTS[Number(d)]).join('');
  return `10^{${(log10 / 10 ** power).toPrecision(3)} × 10${digits}}`;
}

/** A probability given by its base-10 logarithm: "37.5%", "1 in 1.27 × 10^{30}". */
export function oddsText(log10p: number): string {
  if (Number.isNaN(log10p)) return '—';
  if (log10p === -Infinity) return 'impossible';
  if (log10p >= -1e-9) return 'certain';
  if (log10p > -1) return `${Number((100 * 10 ** log10p).toPrecision(3))}%`;
  return `1 in ${countText(-log10p)}`;
}

const MINUTE = 60;
const DAY = 86_400;
const YEAR = 365.25 * DAY;
/** Age of the universe, s: 13.8 thousand million years. */
export const AGE_OF_UNIVERSE = 13.8e9 * YEAR;

/** A length of time given by the base-10 logarithm of its number of seconds. */
export function durationText(log10s: number): string {
  if (log10s < Math.log10(2 * MINUTE)) {
    const s = 10 ** log10s;
    return s < 1e-3 ? `${countText(log10s)} s` : `${Number(s.toPrecision(3))} s`;
  }
  const s = log10s < 300 ? 10 ** log10s : Infinity;
  if (s < 2 * 3600) return `${Number((s / MINUTE).toPrecision(3))} minutes`;
  if (s < 2 * DAY) return `${Number((s / 3600).toPrecision(3))} hours`;
  if (s < 2 * YEAR) return `${Number((s / DAY).toPrecision(3))} days`;
  return `${countText(log10s - Math.log10(YEAR))} years`;
}

/** Base-10 logarithm of the average wait, s, for one arrangement among 2ᴺ, with `rate` fresh arrangements a second. */
export const logWait = (n: number, rate: number) => n * Math.LOG10E * Math.LN2 - Math.log10(rate);

/** The largest N whose one-in-2ᴺ arrangement turns up, on average, within the age of the universe. */
export const largestSeen = (rate: number) => Math.floor(Math.log2(rate * AGE_OF_UNIVERSE));

// ————————————————————————————————————————————————————————————— particles in two halves

/** Every arrangement of n labelled particles in two halves, as bit masks (bit i set: particle i is on the left), grouped by the number on the left. */
export function arrangementsByCount(n: number): number[][] {
  const groups: number[][] = Array.from({ length: n + 1 }, () => []);
  for (let mask = 0; mask < 2 ** n; mask++) groups[bitCount(mask)].push(mask);
  return groups;
}

export function bitCount(mask: number): number {
  let c = 0;
  for (let m = mask; m > 0; m >>= 1) c += m & 1;
  return c;
}

/** Simulated time between looks at the gas, in which a typical disc goes about the width of one half. */
const LOOK = 1;

/** n labelled discs in a box whose walls are at temperature 1, looked at now and then to see who is in which half. */
export interface HalvesGas {
  gas: Gas;
  nextLook: number;
  looks: number;
  /** Times each arrangement has been seen, by bit mask. */
  visits: Int32Array;
  /** Times each number on the left has been seen. */
  counts: Int32Array;
  /** 1 for each look that found every disc on the left, else 0. */
  allLeft: RunningMean;
}

export function createHalvesGas(n: number, seed: number): HalvesGas {
  const gas = createGas({ n, width: 2, height: 1, radius: 0.015, temperature: 1, seed });
  gas.bath = { left: 1, right: 1, bottom: 1, top: 1 };
  stepGas(gas, 4);
  return {
    gas,
    nextLook: gas.t + LOOK,
    looks: 0,
    visits: new Int32Array(2 ** n),
    counts: new Int32Array(n + 1),
    allLeft: new RunningMean(),
  };
}

/** Which discs are in the left half now, as a bit mask. */
export function arrangementOf(gas: Gas): number {
  let mask = 0;
  for (let i = 0; i < gas.n; i++) if (gas.x[i] < gas.width / 2) mask |= 1 << i;
  return mask;
}

/** Advance, taking a look whenever one is due. */
export function advanceHalves(h: HalvesGas, dt: number): void {
  const end = h.gas.t + dt;
  while (h.nextLook <= end) {
    stepGas(h.gas, Math.max(0, h.nextLook - h.gas.t));
    h.nextLook += LOOK;
    const mask = arrangementOf(h.gas);
    h.looks++;
    h.visits[mask]++;
    h.counts[bitCount(mask)]++;
    h.allLeft.add(mask === 2 ** h.gas.n - 1 ? 1 : 0);
  }
  stepGas(h.gas, Math.max(0, end - h.gas.t));
}

/**
 * How fast the odds fall with distance from even: the chance that a fraction
 * ½(1 + δ) of N is on the left goes as e^{−N·rate(δ)}.
 */
export function deviationRate(delta: number): number {
  const d = Math.abs(delta);
  if (d > 1) return Infinity;
  if (d === 1) return Math.LN2;
  if (d < 0.02) {
    const s = d * d;
    return s * (1 / 2 + s * (1 / 12 + s * (1 / 30 + s / 56)));
  }
  return 0.5 * ((1 + d) * Math.log1p(d) + (1 - d) * Math.log1p(-d));
}

/** ln of the chance that exactly k of n are on the left. */
export const logHalves = (n: number, k: number) => logBinomial(n, k) - n * Math.LN2;

/** The chance of a fraction ½(1 + δ) on the left over the chance of an even split: counted up to 1000 particles (n even), by the large-n formula beyond. */
export function peakShape(n: number, delta: number): number {
  if (Math.abs(delta) > 1) return 0;
  if (n > 1000) return Math.exp(-n * deviationRate(delta));
  return Math.exp(logHalves(n, Math.round((n / 2) * (1 + delta))) - logHalves(n, n / 2));
}

/** The largest n for which probabilities are summed term by term. */
export const COUNTED_LIMIT = 1e6;

/** Log base 10 of the chance that the number on the left differs from n/2 by at least the fraction δ of itself, either way. */
export function logTail(n: number, delta: number): number {
  if (delta <= 0) return 0;
  if (delta > 1) return -Infinity;
  if (n > COUNTED_LIMIT) return Math.min(0, logErfc(Math.sqrt(n * deviationRate(delta))) * Math.LOG10E);
  const first = Math.ceil((n / 2) * (1 + delta) - 1e-9 * n);
  if (2 * first <= n) return 0;
  if (first > n) return -Infinity;
  let term = 1;
  let sum = 0;
  for (let k = first; k <= n && term > 1e-17 * sum; k++) {
    sum += term;
    term *= (n - k) / (k + 1);
  }
  return Math.min(0, (logHalves(n, first) + Math.log(2 * sum)) * Math.LOG10E);
}

/** ln erfc(x) for x ≥ 0: the series for small x, the continued fraction beyond. */
export function logErfc(x: number): number {
  if (x < 2) {
    let term = x;
    let sum = x;
    for (let k = 1; k < 60; k++) {
      term *= (-x * x) / k;
      sum += term / (2 * k + 1);
    }
    return Math.log1p((-2 / Math.sqrt(Math.PI)) * sum);
  }
  let f = x;
  for (let k = 60; k >= 1; k--) f = x + k / 2 / f;
  return -x * x - 0.5 * Math.log(Math.PI) - Math.log(f);
}

/** Root-mean-square spread of (number on the left) ÷ (n/2) about 1, summed over the exact counts. Compare 1/√n. */
export function countedWidth(n: number): number {
  const reach = Math.min(Math.floor(n / 2), Math.ceil(6 * Math.sqrt(n)));
  const middle = Math.floor(n / 2);
  let weight = 0;
  let square = 0;
  for (let k = middle - reach; k <= Math.min(n, middle + reach + 1); k++) {
    const p = Math.exp(logHalves(n, k));
    weight += p;
    square += p * (k / (n / 2) - 1) ** 2;
  }
  return Math.sqrt(square / weight);
}

/** Molecules per cubic metre of air at 20 °C and one atmosphere, P/kT. */
export const AIR_DENSITY = ATM / (K_B * (ZERO_C + 20));

// ————————————————————————————————————————————————————————————— poker hands

/** The ten kinds of hand and the number of five-card hands of each, rarest last. They add up to C(52, 5). */
export const HANDS: readonly { name: string; count: number }[] = [
  { name: 'nothing', count: (binomial(13, 5) - 10) * (4 ** 5 - 4) },
  { name: 'one pair', count: 13 * 6 * binomial(12, 3) * 4 ** 3 },
  { name: 'two pairs', count: binomial(13, 2) * 6 * 6 * 11 * 4 },
  { name: 'three of a kind', count: 13 * 4 * binomial(12, 2) * 4 ** 2 },
  { name: 'straight', count: 10 * (4 ** 5 - 4) },
  { name: 'flush', count: 4 * (binomial(13, 5) - 10) },
  { name: 'full house', count: 13 * 4 * 12 * 6 },
  { name: 'four of a kind', count: 13 * 48 },
  { name: 'straight flush', count: 4 * 9 },
  { name: 'royal flush', count: 4 },
];

export const ALL_HANDS = binomial(52, 5);

const tally = new Uint8Array(13);

/** Index into HANDS. Card c has rank c mod 13 (0 is the two, 12 the ace) and suit ⌊c/13⌋. */
export function classifyHand(cards: ArrayLike<number>): number {
  tally.fill(0);
  let flush = true;
  let ranks = 0;
  for (let i = 0; i < 5; i++) {
    tally[cards[i] % 13]++;
    ranks |= 1 << cards[i] % 13;
    if (Math.floor(cards[i] / 13) !== Math.floor(cards[0] / 13)) flush = false;
  }
  let pairs = 0;
  let most = 0;
  for (let r = 0; r < 13; r++) {
    if (tally[r] === 2) pairs++;
    if (tally[r] > most) most = tally[r];
  }
  if (most === 4) return 7;
  if (most === 3) return pairs === 1 ? 6 : 3;
  if (pairs === 2) return 2;
  if (pairs === 1) return 1;
  const royal = ranks === 0b1111100000000;
  // Five in a row, or ace to five.
  const straight = royal || (ranks & -ranks) * 31 === ranks || ranks === 0b1000000001111;
  if (straight && flush) return royal ? 9 : 8;
  if (flush) return 5;
  return straight ? 4 : 0;
}

/** Shuffle five fresh cards to the front of the deck. */
export function deal(deck: Uint8Array, rng: Rng): void {
  for (let i = 0; i < 5; i++) {
    const j = i + rng.int(52 - i);
    const c = deck[i];
    deck[i] = deck[j];
    deck[j] = c;
  }
}

/** The same five cards, whatever their order, give the same key. */
export function handKey(cards: ArrayLike<number>): number {
  const sorted = [cards[0], cards[1], cards[2], cards[3], cards[4]].sort((a, b) => a - b);
  return sorted.reduce((key, c) => key * 52 + c, 0);
}

// ————————————————————————————————————————————————————————————— sharing quanta

/** ln Ω(N, q): ways for N oscillators to hold q identical quanta, C(q + N − 1, q). */
export const logOmega = (n: number, q: number) => (q < 0 ? -Infinity : logBinomial(q + n - 1, q));

/** Ω(N, q + 1) ÷ Ω(N, q): how many times as many arrangements one more quantum brings. */
export const gainFactor = (n: number, q: number) => (q + n) / (q + 1);

/** Every way for N oscillators to hold q quanta, one list of occupations each. */
export function sharings(n: number, q: number): number[][] {
  if (n === 1) return [[q]];
  const out: number[][] = [];
  for (let first = q; first >= 0; first--) for (const rest of sharings(n - 1, q - first)) out.push([first, ...rest]);
  return out;
}

export interface EnergySplits {
  /** ln Ω_A, ln Ω_B and their sum, for 0 … q quanta in A. */
  logA: Float64Array;
  logB: Float64Array;
  logAB: Float64Array;
  /** ln Ω of the two blocks taken as one. */
  logTotal: number;
  /** The fraction of all arrangements with each split. */
  p: Float64Array;
  /** The most probable split. */
  peak: number;
  mean: number;
  deviation: number;
}

/** Every way of dividing q quanta between blocks of nA and nB oscillators. */
export function energySplits(nA: number, nB: number, q: number): EnergySplits {
  const logA = new Float64Array(q + 1);
  const logB = new Float64Array(q + 1);
  const logAB = new Float64Array(q + 1);
  const p = new Float64Array(q + 1);
  const logTotal = logOmega(nA + nB, q);
  let peak = 0;
  for (let k = 0; k <= q; k++) {
    logA[k] = logOmega(nA, k);
    logB[k] = logOmega(nB, q - k);
    logAB[k] = logA[k] + logB[k];
    p[k] = Math.exp(logAB[k] - logTotal);
    if (logAB[k] > logAB[peak] + 1e-12) peak = k;
  }
  const n = nA + nB;
  const mean = (q * nA) / n;
  const deviation = Math.sqrt((q * nA * nB * (n + q)) / (n * n * (n + 1)));
  return { logA, logB, logAB, logTotal, p, peak, mean, deviation };
}

/** One of the arrangements of q quanta among n oscillators, all equally likely: a random row of stars and bars. */
export function randomSharing(n: number, q: number, rng: Rng): Int32Array {
  const out = new Int32Array(n);
  let bars = n - 1;
  let left = q + n - 1;
  let at = 0;
  for (let i = 0; i < q + n - 1; i++, left--) {
    if (rng.uniform() * left < bars) {
      bars--;
      at++;
    } else {
      out[at]++;
    }
  }
  return out;
}

/** Two blocks of oscillators and the quanta they hold. A is the first nA oscillators. */
export interface Blocks {
  nA: number;
  quanta: Int32Array;
  inA: number;
  q: number;
  /** Hops tried, and quanta that crossed to a split with more, fewer or just as many arrangements. */
  tries: number;
  uphill: number;
  downhill: number;
  level: number;
}

export function createBlocks(nA: number, nB: number, qA: number, qB: number, rng: Rng): Blocks {
  const quanta = new Int32Array(nA + nB);
  quanta.set(randomSharing(nA, qA, rng), 0);
  quanta.set(randomSharing(nB, qB, rng), nA);
  return { nA, quanta, inA: qA, q: qA + qB, tries: 0, uphill: 0, downhill: 0, level: 0 };
}

/**
 * Try one hop: choose an oscillator and another at random, and if the first
 * has a quantum, move one to the second. Any hop and its reverse are equally
 * likely, so in the long run every arrangement is visited equally often.
 * Returns the change in the number of quanta in A.
 */
export function hop(b: Blocks, rng: Rng): -1 | 0 | 1 {
  const n = b.quanta.length;
  b.tries++;
  const from = rng.int(n);
  let to = rng.int(n - 1);
  if (to >= from) to++;
  if (b.quanta[from] === 0) return 0;
  b.quanta[from]--;
  b.quanta[to]++;
  const fromA = from < b.nA;
  if (fromA === to < b.nA) return 0;
  // Arrangements after ÷ before, for the two blocks together.
  const nFrom = fromA ? b.nA : n - b.nA;
  const qFrom = fromA ? b.inA : b.q - b.inA;
  const gained = gainFactor(n - nFrom, b.q - qFrom) / gainFactor(nFrom, qFrom - 1);
  if (gained > 1 + 1e-12) b.uphill++;
  else if (gained < 1 - 1e-12) b.downhill++;
  else b.level++;
  const change = fromA ? -1 : 1;
  b.inA += change;
  return change;
}

// ————————————————————————————————————————————————————————————— shuffling

export type ShuffleKind = 'cards' | 'dye' | 'coins';

/** side × side cells, each 0 or 1, starting perfectly ordered. */
export interface Shuffle {
  kind: ShuffleKind;
  side: number;
  n: number;
  cells: Uint8Array;
  moves: number;
  /** Ones in the ordered place: red cards in the top half, dye in the left half, or heads anywhere. */
  home: number;
}

const atHome = (s: { kind: ShuffleKind; side: number; n: number }, i: number) =>
  s.kind === 'coins' || (s.kind === 'cards' ? 2 * i < s.n : 2 * (i % s.side) < s.side);

export function createShuffle(kind: ShuffleKind, side: number): Shuffle {
  const n = side * side;
  const shape = { kind, side, n };
  const cells = Uint8Array.from({ length: n }, (_, i) => (atHome(shape, i) ? 1 : 0));
  return { ...shape, cells, moves: 0, home: kind === 'coins' ? n : n / 2 };
}

function swap(s: Shuffle, i: number, j: number): void {
  if (s.cells[i] === s.cells[j]) return;
  if (atHome(s, i) !== atHome(s, j)) s.home += atHome(s, i) === (s.cells[j] === 1) ? 1 : -1;
  const c = s.cells[i];
  s.cells[i] = s.cells[j];
  s.cells[j] = c;
}

/** Cards: exchange two at random. Coins: toss one at random. Dye: exchange a random cell with a neighbour to its right or below. */
export function shuffle(s: Shuffle, moves: number, rng: Rng): void {
  for (let k = 0; k < moves; k++) {
    if (s.kind === 'coins') {
      const i = rng.int(s.n);
      const face = rng.int(2);
      s.home += face - s.cells[i];
      s.cells[i] = face;
    } else if (s.kind === 'cards') {
      const i = rng.int(s.n);
      let j = rng.int(s.n - 1);
      if (j >= i) j++;
      swap(s, i, j);
    } else {
      const i = rng.int(s.n);
      if (rng.int(2) === 0) {
        if ((i % s.side) + 1 < s.side) swap(s, i, i + 1);
      } else if (i + s.side < s.n) {
        swap(s, i, i + s.side);
      }
    }
  }
  s.moves += moves;
}

/** The fraction in the ordered place: 1 at the start, about ½ when shuffled. */
export const orderOf = (s: Shuffle) => s.home / (s.kind === 'coins' ? s.n : s.n / 2);

const dyeMode = (side: number, k: number) => 2 - 2 * Math.cos((Math.PI * k) / side);

/** Moves in which the average's distance from ½ falls by a factor e (for the dye, once only the slowest part is left). */
export function relaxationMoves(kind: ShuffleKind, side: number): number {
  const n = side * side;
  if (kind === 'coins') return n;
  if (kind === 'cards') return (n - 1) / 2;
  return (2 * n) / dyeMode(side, 1);
}

/** The exact average of orderOf after so many moves. */
export function expectedOrder(kind: ShuffleKind, side: number, moves: number): number {
  const n = side * side;
  if (kind === 'coins') return 0.5 + 0.5 * (1 - 1 / n) ** moves;
  if (kind === 'cards') return 0.5 + 0.5 * (1 - 2 / (n - 1)) ** moves;
  // Each Fourier mode across the box fades at its own rate; even ones are absent from the start.
  let sum = 0.5;
  for (let k = 1; k < side; k += 2) {
    let a = 0;
    for (let x = 0; 2 * x < side; x++) a += Math.cos((Math.PI * k * (x + 0.5)) / side);
    sum += ((4 * a * a) / (side * side)) * (1 - dyeMode(side, k) / (2 * n)) ** moves;
  }
  return sum;
}

/** The exact scatter of orderOf once everything is shuffled. */
export const shuffledScatter = (kind: ShuffleKind, n: number) => 0.5 / Math.sqrt(kind === 'coins' ? n : n - 1);

// ————————————————————————————————————————————————————————————— two messes

/** ln of the ways to put `marks` marks on a side × side board: anywhere, or the same number in every row. */
export const logFreeMess = (side: number, marks: number) => logBinomial(side * side, marks);
export const logRowMess = (side: number, marks: number) => side * logBinomial(side, marks / side);

function choose(cells: Uint8Array, from: number, count: number, marks: number, rng: Rng): void {
  let need = marks;
  for (let i = 0; i < count; i++) {
    if (rng.uniform() * (count - i) < need) {
      cells[from + i] = 1;
      need--;
    }
  }
}

/** A board drawn at random from all those with the given marks, or from those with equal rows. */
export function randomMess(side: number, marks: number, equalRows: boolean, rng: Rng): Uint8Array {
  const cells = new Uint8Array(side * side);
  if (equalRows) for (let row = 0; row < side; row++) choose(cells, row * side, side, marks / side, rng);
  else choose(cells, 0, side * side, marks, rng);
  return cells;
}

/** How many marks each row of a board holds. */
export function rowCounts(cells: Uint8Array, side: number): number[] {
  return Array.from({ length: side }, (_, row) => cells.subarray(row * side, (row + 1) * side).reduce((a, b) => a + b, 0));
}

// ————————————————————————————————————————————————————————————— order from counting

/**
 * Two big blocks and n small ones on a lattice whose edges join. The small
 * blocks may not overlap a big one but pass freely through one another, so
 * with the big blocks held still the number of arrangements is
 * (places left for a small one) to the power n.
 */
export const CROWD = { width: 24, height: 14, big: 4, small: 3 };
/** Width of the square of positions forbidden to a small block by a big one. */
const FORBIDDEN = CROWD.big + CROWD.small - 1;

const wrapped = (d: number, size: number) => Math.abs(d - size * Math.round(d / size));

/** May the big blocks be this far apart, corner to corner? */
export function bigsFit(dx: number, dy: number): boolean {
  return wrapped(dx, CROWD.width) >= CROWD.big || wrapped(dy, CROWD.height) >= CROWD.big;
}

/** Places left for a small block when the big ones are this far apart. */
export function freePlaces(dx: number, dy: number): number {
  const ox = Math.max(0, FORBIDDEN - wrapped(dx, CROWD.width));
  const oy = Math.max(0, FORBIDDEN - wrapped(dy, CROWD.height));
  return CROWD.width * CROWD.height - 2 * FORBIDDEN * FORBIDDEN + ox * oy;
}

/** Are the big blocks side against side, with no room for a small one in the gap? */
export function bigsTouch(dx: number, dy: number): boolean {
  const ax = wrapped(dx, CROWD.width);
  const ay = wrapped(dy, CROWD.height);
  return (ax === CROWD.big && ay < CROWD.big) || (ay === CROWD.big && ax < CROWD.big);
}

/** The exact chance that the big blocks touch, over all the arrangements with n small ones. */
export function touchChance(n: number): number {
  let all = 0;
  let touching = 0;
  for (let dx = 0; dx < CROWD.width; dx++) {
    for (let dy = 0; dy < CROWD.height; dy++) {
      if (!bigsFit(dx, dy)) continue;
      const weight = (freePlaces(dx, dy) / freePlaces(CROWD.big, 0)) ** n;
      all += weight;
      if (bigsTouch(dx, dy)) touching += weight;
    }
  }
  return touching / all;
}

export interface Crowd {
  n: number;
  /** Positions of the two big blocks, then of the small ones. */
  x: Int32Array;
  y: Int32Array;
  tries: number;
  /** Tries after which the big blocks were touching. */
  touching: number;
  rng: Rng;
}

const mod = (v: number, size: number) => ((v % size) + size) % size;

/** Does a small block at (sx, sy) overlap a big one at (bx, by)? */
function collides(bx: number, by: number, sx: number, sy: number): boolean {
  const dx = mod(sx - bx + CROWD.small - 1, CROWD.width);
  const dy = mod(sy - by + CROWD.small - 1, CROWD.height);
  return dx < FORBIDDEN && dy < FORBIDDEN;
}

export function createCrowd(n: number, seed: number): Crowd {
  const rng = makeRng(seed);
  const x = new Int32Array(n + 2);
  const y = new Int32Array(n + 2);
  x[0] = 4;
  x[1] = 16;
  y[0] = y[1] = 5;
  for (let i = 2; i < n + 2; i++) {
    do {
      x[i] = rng.int(CROWD.width);
      y[i] = rng.int(CROWD.height);
    } while (collides(x[0], y[0], x[i], y[i]) || collides(x[1], y[1], x[i], y[i]));
  }
  return { n, x, y, tries: 0, touching: 0, rng };
}

/** Would the arrangement be allowed with block i at (px, py)? */
function allowed(c: Crowd, i: number, px: number, py: number): boolean {
  if (i >= 2) return !collides(c.x[0], c.y[0], px, py) && !collides(c.x[1], c.y[1], px, py);
  if (!bigsFit(px - c.x[1 - i], py - c.y[1 - i])) return false;
  for (let k = 2; k < c.n + 2; k++) if (collides(px, py, c.x[k], c.y[k])) return false;
  return true;
}

/** Try `tries` moves of one block by one place, half of them of a big one; moves into an overlap are refused. */
export function stepCrowd(c: Crowd, tries: number): void {
  const { rng } = c;
  for (let t = 0; t < tries; t++) {
    const i = c.n === 0 || rng.int(2) === 0 ? rng.int(2) : 2 + rng.int(c.n);
    const direction = rng.int(4);
    const px = mod(c.x[i] + (direction === 0 ? 1 : direction === 1 ? -1 : 0), CROWD.width);
    const py = mod(c.y[i] + (direction === 2 ? 1 : direction === 3 ? -1 : 0), CROWD.height);
    if (allowed(c, i, px, py)) {
      c.x[i] = px;
      c.y[i] = py;
    }
    c.tries++;
    if (bigsTouch(c.x[0] - c.x[1], c.y[0] - c.y[1])) c.touching++;
  }
}

/** Is every block where it may be? */
export function crowdIsLegal(c: Crowd): boolean {
  for (let i = 1; i < c.n + 2; i++) if (!allowed(c, i, c.x[i], c.y[i])) return false;
  return true;
}
