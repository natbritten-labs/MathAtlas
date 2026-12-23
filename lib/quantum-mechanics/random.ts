/** A small seeded generator (mulberry32), so a demo's run can be repeated and tested. */
export function makeRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A normally distributed number of mean 0 and variance 1 (Box–Muller). */
export function gaussian(rand: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
}

/** Running sums of the weights, for drawing from a distribution with `draw`. */
export function cumulative(weights: ArrayLike<number>): Float64Array {
  const c = new Float64Array(weights.length);
  let s = 0;
  for (let i = 0; i < weights.length; i++) c[i] = s += Math.max(0, weights[i]);
  return c;
}

/** An index drawn with probability proportional to its weight. */
export function draw(c: Float64Array, rand: () => number): number {
  const target = rand() * c[c.length - 1];
  let lo = 0;
  let hi = c.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (c[mid] > target) hi = mid;
    else lo = mid + 1;
  }
  return lo;
}

/**
 * Pearson's χ² of counts against probabilities, pooling neighbouring bins until each expects at
 * least five. `z` measures the surprise in standard deviations (Wilson and Hilferty's
 * approximation): within about ±2, the counts are what chance would give.
 */
export function chiSquare(counts: ArrayLike<number>, probabilities: ArrayLike<number>): { chi2: number; dof: number; z: number } {
  let n = 0;
  let norm = 0;
  for (let i = 0; i < counts.length; i++) {
    n += counts[i];
    norm += probabilities[i];
  }
  let chi2 = 0;
  let bins = 0;
  let o = 0;
  let e = 0;
  let lastO = 0;
  let lastE = 0;
  for (let i = 0; i < counts.length; i++) {
    o += counts[i];
    e += (n * probabilities[i]) / norm;
    if (e >= 5) {
      chi2 += (o - e) ** 2 / e;
      bins++;
      lastO = o;
      lastE = e;
      o = e = 0;
    }
  }
  if (e > 0 && bins > 0) {
    // Add what is left over to the last full bin.
    chi2 += (lastO + o - lastE - e) ** 2 / (lastE + e) - (lastO - lastE) ** 2 / lastE;
  }
  const dof = Math.max(0, bins - 1);
  const z = dof > 0 ? ((chi2 / dof) ** (1 / 3) - (1 - 2 / (9 * dof))) / Math.sqrt(2 / (9 * dof)) : 0;
  return { chi2, dof, z };
}
