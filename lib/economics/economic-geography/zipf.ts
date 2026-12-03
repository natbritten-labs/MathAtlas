/**
 * Zipf's law for cities and the growth processes that do and do not produce
 * it. Gibrat's law (1931): a city's growth rate does not depend on its size.
 * Pure proportional growth makes sizes lognormal with an ever-widening
 * spread; Gabaix (1999) showed that adding a floor below which cities cannot
 * shrink (relative to the average) gives a steady state whose upper tail is a
 * power law, P(size > s) ∝ s^{−ζ}, with ζ = 1/(1 − floor) → 1 as the floor → 0.
 */

/** A small seeded generator (mulberry32) so a simulation can be replayed. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A standard normal draw by the Box–Muller transform. */
export function normal(rand: () => number): number {
  const u = Math.max(rand(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

export type GrowthRule = 'additive' | 'proportional' | 'floor';

/**
 * One year of growth for every city, in place. Sizes are kept relative to the
 * average (so the mean stays 1).
 *  - 'additive': each city gains or loses a random number of people,
 *    the same spread for big and small, and cannot fall below zero;
 *  - 'proportional': Gibrat, each city grows by a random percentage
 *    (mean-preserving lognormal shocks);
 *  - 'floor': Gibrat with Gabaix's reflecting floor at `floor` × average.
 */
export function growStep(sizes: number[], rule: GrowthRule, rand: () => number, volatility = 0.1, floor = 0.2): void {
  for (let i = 0; i < sizes.length; i++) {
    const z = normal(rand);
    if (rule === 'additive') sizes[i] = Math.max(0, sizes[i] + volatility * z);
    else sizes[i] *= Math.exp(volatility * z - (volatility * volatility) / 2);
  }
  const mean = sizes.reduce((s, v) => s + v, 0) / sizes.length;
  if (mean <= 0) return;
  for (let i = 0; i < sizes.length; i++) {
    sizes[i] /= mean;
    if (rule === 'floor') sizes[i] = Math.max(floor, sizes[i]);
  }
}

/** Gabaix's steady-state tail exponent for a floor at `floor` × average size: ζ = 1/(1 − floor). */
export function steadyStateExponent(floor: number): number {
  return 1 / (1 - floor);
}

/**
 * Fit a Zipf exponent to the `top` largest sizes by least squares of
 * log(rank − shift) on log(size): the slope is −ζ. A shift of ½ is the
 * Gabaix–Ibragimov (2011) correction, which removes most of the small-sample
 * bias of the plain rank regression (shift 0). Returns ζ and the intercept.
 */
export function fitZipf(sizes: number[], top = sizes.length, shift = 0.5): { zeta: number; intercept: number } {
  const sorted = [...sizes].filter((s) => s > 0).sort((a, b) => b - a).slice(0, top);
  const n = sorted.length;
  if (n < 2) return { zeta: NaN, intercept: NaN };
  const xs = sorted.map((s) => Math.log(s));
  const ys = sorted.map((_, i) => Math.log(i + 1 - shift));
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) * (xs[i] - mx);
  }
  const slope = sxy / sxx;
  return { zeta: -slope, intercept: my - slope * mx };
}

/**
 * The twenty most populous US cities at the 2020 Census (April 1, 2020;
 * populations within city limits, in thousands, rounded). City limits are
 * administrative, which flatters some cities and shortchanges others;
 * metropolitan areas follow Zipf's law more closely.
 */
export const US_CITIES_2020: [string, number][] = [
  ['New York', 8804],
  ['Los Angeles', 3899],
  ['Chicago', 2746],
  ['Houston', 2305],
  ['Phoenix', 1608],
  ['Philadelphia', 1604],
  ['San Antonio', 1435],
  ['San Diego', 1387],
  ['Dallas', 1304],
  ['San Jose', 1013],
  ['Austin', 962],
  ['Jacksonville', 950],
  ['Fort Worth', 919],
  ['Columbus', 906],
  ['Indianapolis', 888],
  ['Charlotte', 875],
  ['San Francisco', 874],
  ['Seattle', 737],
  ['Denver', 716],
  ['Washington', 690],
];
