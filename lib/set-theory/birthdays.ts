/**
 * The birthday problem as a question about injections.
 *
 * Giving n people birthdays is a function from the n people to the days of the year. Everyone has a
 * different birthday exactly when that function is injective, so with equally likely days
 *   P(all different) = 365·364·…·(365 − n + 1) / 365ⁿ = injections / all functions.
 * With real birthdays (US births 2000–2014, 366 days with February 29 at its real, small frequency)
 * the days are not equally likely, and the chance that n independent draws are all different is
 * computed exactly by `injectiveProbabilityWeighted`. Munford (1977) proved that any unequal
 * distribution makes a shared birthday at least as likely as equal days do.
 */
import { injectiveProbability, injectiveProbabilityWeighted } from './functions';
import { BIRTHS_BY_DAY, MONTH_LENGTHS } from './data/births';
import { seededRng } from '../crypto/random';

/** Days in the equal-birthday model (February 29 ignored, as in the classic problem). */
export const EQUAL_DAYS = 365;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The calendar date of a day index 0…365 in the 366-day calendar of BIRTHS_BY_DAY, e.g. "September 12". */
export function dayName(index: number): string {
  if (!Number.isInteger(index) || index < 0 || index >= BIRTHS_BY_DAY.length) return '—';
  let d = index;
  for (let m = 0; m < 12; m++) {
    if (d < MONTH_LENGTHS[m]) return `${MONTHS[m]} ${d + 1}`;
    d -= MONTH_LENGTHS[m];
  }
  return '—';
}

/** The probability that n people all have different birthdays when all 365 days are equally likely. */
export function distinctEqual(n: number): number {
  return injectiveProbability(Math.max(0, Math.floor(n)), EQUAL_DAYS);
}

/** The same with real US birthday frequencies (366 days, February 29 at its real frequency). */
export function distinctReal(n: number): number {
  return injectiveProbabilityWeighted(Math.max(0, Math.floor(n)), BIRTHS_BY_DAY);
}

export type BirthdayModel = 'equal' | 'real';

/** P(at least two of n people share a birthday) under a model. */
export function sharedProbability(n: number, model: BirthdayModel): number {
  return 1 - (model === 'equal' ? distinctEqual(n) : distinctReal(n));
}

/** P(some shared birthday) for n = 0, 1, …, maxN under both models, for drawing the curves. */
export function sharedCurves(maxN: number): { equal: number[]; real: number[] } {
  const top = Math.max(0, Math.floor(maxN));
  const equal: number[] = [];
  const real: number[] = [];
  for (let n = 0; n <= top; n++) {
    equal.push(sharedProbability(n, 'equal'));
    real.push(sharedProbability(n, 'real'));
  }
  return { equal, real };
}

/** The smallest n for which a shared birthday has probability at least ½. */
export function threshold(model: BirthdayModel): number {
  for (let n = 1; n <= 366; n++) if (sharedProbability(n, model) >= 0.5) return n;
  return 367;
}

export interface Room {
  /** Each person's birthday, as a day index (0…365 for the real model, 0…364 for equal days). */
  days: number[];
  /** The first person (in order) whose birthday was already taken, and who had it first; null if all differ. */
  firstShared: { earlier: number; later: number; day: number } | null;
}

/**
 * A room of n people with random birthdays, drawn from a seeded generator so a run can be repeated.
 * The real model draws from the 366 birth totals (each day with probability proportional to its
 * births); the equal model draws uniformly from 365 days.
 */
export function simulateRoom(n: number, seed: number, model: BirthdayModel = 'real'): Room {
  const rng = seededRng(seed);
  const count = Math.max(0, Math.floor(n));
  const draw = model === 'equal' ? () => Math.floor(rng() * EQUAL_DAYS) : realSampler(rng);
  const days: number[] = [];
  const firstOn = new Map<number, number>();
  let firstShared: Room['firstShared'] = null;
  for (let i = 0; i < count; i++) {
    const d = draw();
    days.push(d);
    const prev = firstOn.get(d);
    if (prev === undefined) firstOn.set(d, i);
    else if (!firstShared) firstShared = { earlier: prev, later: i, day: d };
  }
  return { days, firstShared };
}

let cumulative: number[] | null = null;

function realSampler(rng: () => number): () => number {
  if (!cumulative) {
    cumulative = [];
    let s = 0;
    for (const w of BIRTHS_BY_DAY) cumulative.push((s += w));
  }
  const cum = cumulative;
  const total = cum[cum.length - 1];
  return () => {
    const u = rng() * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] > u) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  };
}

/** Each day's share of all births, relative to an average day (1 = average), for the 366 days. */
export function relativeFrequency(): number[] {
  const mean = BIRTHS_BY_DAY.reduce((a, b) => a + b, 0) / BIRTHS_BY_DAY.length;
  return BIRTHS_BY_DAY.map((b) => b / mean);
}

/** The k most and k least common birthdays, as day indices with their totals. */
export function extremeDays(k: number): { most: { day: number; births: number }[]; least: { day: number; births: number }[] } {
  const all = BIRTHS_BY_DAY.map((births, day) => ({ day, births }));
  const sorted = [...all].sort((a, b) => b.births - a.births || a.day - b.day);
  const c = Math.max(0, Math.min(Math.floor(k), all.length));
  return { most: sorted.slice(0, c), least: sorted.slice(all.length - c).reverse() };
}
