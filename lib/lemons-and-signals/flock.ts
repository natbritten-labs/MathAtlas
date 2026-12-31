import { displaySchedule, type DisplayModel } from './signaling';

/**
 * The flock of the module’s opening picture: the lesson’s continuous display
 * model (strength uniform on [1, 2], γ = 1), with one thing added. There is a
 * longest train that any bird can grow, S, the one that the strongest bird has
 * when costs are as in the lesson.
 *
 * A train s costs a bird of strength θ the amount k·s/θ, and he gains the
 * strength that onlookers infer. If separation were possible for all, bird θ
 * would grow (θ² − 1)/(2k). When trains get cheaper (k < 1) the strongest run
 * out of length. The equilibrium then has a cut-off θ̂: below it the birds are
 * sorted as before, above it all grow the longest train and are taken for the
 * average of their group, (θ̂ + 2)/2. The bird at the cut-off is indifferent:
 *
 *   θ̂ − (θ̂² − 1)/(2θ̂) = (θ̂ + 2)/2 − C/θ̂,   which gives   θ̂ = ½ + C,
 *
 * where C = k·S is what a longest train costs the weakest bird. So the trains
 * sort every bird as long as C ≥ 3/2, and tell nothing at all once C ≤ 1/2,
 * which is what the weakest gains by passing for average.
 */
const FLOCK: DisplayModel = { lo: 1, hi: 2, gamma: 1 };

/** The longest train there is */
export const LONGEST = displaySchedule(FLOCK, FLOCK.hi);

/** At this cost to the weakest bird, or above it, no two birds have the same train */
export const ALL_SORTED = FLOCK.hi - 0.5;
/** At this cost, or below it, every bird grows the longest train */
export const ALL_ALIKE = (FLOCK.lo + FLOCK.hi) / 2 - FLOCK.lo;

/** The birds in the picture, from the weakest to the strongest */
export const STRENGTHS = Array.from({ length: 7 }, (_, i) => FLOCK.lo + (i / 6) * (FLOCK.hi - FLOCK.lo));

/** Birds above this strength all grow the longest train */
export function cutoff(fullCost: number): number {
  return Math.min(FLOCK.hi, Math.max(FLOCK.lo, 0.5 + fullCost));
}

export interface Choice {
  train: number;
  /** what the train costs this bird */
  cost: number;
  /** the strength that an onlooker takes him to have */
  seen: number;
  /** whether other strengths have the same train */
  alike: boolean;
}

/** What a bird does in equilibrium, when a longest train costs the weakest bird `fullCost` */
export function choice(strength: number, fullCost: number): Choice {
  const k = fullCost / LONGEST;
  const cut = cutoff(fullCost);
  const alike = fullCost < ALL_SORTED && (strength > cut || fullCost <= ALL_ALIKE);
  const train = alike ? LONGEST : displaySchedule(FLOCK, strength) / k;
  return { train, cost: (k * train) / strength, seen: alike ? (cut + FLOCK.hi) / 2 : strength, alike };
}

/** The strength that an onlooker infers from a train. One that nobody grows is put down to the strongest bird that is still sorted. */
export function inferred(train: number, fullCost: number): number {
  const cut = cutoff(fullCost);
  if (fullCost < ALL_SORTED && train >= LONGEST - 1e-12) return (cut + FLOCK.hi) / 2;
  return Math.min(cut, Math.sqrt(1 + (2 * train * fullCost) / LONGEST));
}
